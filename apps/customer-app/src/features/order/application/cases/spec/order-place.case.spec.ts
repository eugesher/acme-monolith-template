import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { IIdempotencyCorePort } from '@acme-core/contracts/idempotency';
import type { IProductCorePort } from '@acme-core/contracts/product';

import { OrderAggregate } from '../../../domain';
import { OrderPlaceCase } from '../order-place.case';
import type {
  IOrderLedgerPort,
  IOrderReadRepositoryPort,
  IOrderRepositoryPort,
  IOrderStockPort,
  IOrderView,
} from '../../../outbound';
import type { IOrderPlaceCommand } from '../../types';

describe('OrderPlaceCase', () => {
  let calls: string[];
  let command: IOrderPlaceCommand;
  let orderView: IOrderView;
  let repository: jest.Mocked<IOrderRepositoryPort>;
  let readRepository: jest.Mocked<IOrderReadRepositoryPort>;
  let idempotency: jest.Mocked<IIdempotencyCorePort>;
  let ledger: jest.Mocked<IOrderLedgerPort>;
  let product: jest.Mocked<IProductCorePort>;
  let stock: jest.Mocked<IOrderStockPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let placeCase: OrderPlaceCase;

  beforeEach(() => {
    calls = [];
    command = {
      customerId: 'customer-1',
      productIds: ['100', '103', '100'],
      idempotencyKey: 'key-1',
    };
    orderView = {
      id: '610',
      createdAt: '2026-01-05T08:00:00.000Z',
      orderProducts: [
        { id: '620', product: { id: '100', sku: 'SKU-0001', name: 'Lamp' } },
        { id: '621', product: { id: '103', sku: 'SKU-0004', name: 'Chair' } },
        { id: '622', product: { id: '100', sku: 'SKU-0001', name: 'Lamp' } },
      ],
    };
    repository = { insert: jest.fn() };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(
        OrderAggregate.reconstitute({
          id: '610',
          customerId: 'customer-1',
          createdAt: new Date('2026-01-05T08:00:00.000Z'),
          lines: [
            { id: '620', productId: '100' },
            { id: '621', productId: '103' },
            { id: '622', productId: '100' },
          ],
        }),
      );
    });
    readRepository = { list: jest.fn(), findOne: jest.fn() };
    readRepository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve(orderView);
    });
    idempotency = { run: jest.fn(), purge: jest.fn() };
    idempotency.run.mockImplementation(async (_command, work) => {
      calls.push('claim');

      const response = await work();

      calls.push('complete');

      return { response, isReplayed: false };
    });
    ledger = { appendPlaced: jest.fn() };
    product = {
      create: jest.fn(),
      update: jest.fn(),
      publish: jest.fn(),
      archive: jest.fn(),
      archiveSoldOut: jest.fn(),
      lockOnSale: jest.fn(),
    };
    product.lockOnSale.mockImplementation(() => {
      calls.push('lockOnSale');

      return Promise.resolve(['100', '103']);
    });
    stock = { subtract: jest.fn() };
    stock.subtract.mockImplementation(() => {
      calls.push('subtract');

      return Promise.resolve();
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    logger = makePinoLoggerMock();
    placeCase = new OrderPlaceCase(
      repository,
      readRepository,
      idempotency,
      ledger,
      product,
      stock,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('under the idempotency key locks the products on sale, writes the order, subtracts the stock and answers the stored order', async () => {
      const view = await placeCase.execute(command);

      expect(view).toEqual(orderView);
      expect(idempotency.run).toHaveBeenCalledWith(
        {
          actorType: 'customer',
          actorId: 'customer-1',
          key: 'key-1',
          body: { productIds: ['100', '103', '100'] },
        },
        expect.any(Function),
      );
      expect(product.lockOnSale).toHaveBeenCalledWith({ productIds: ['100', '103', '100'] });
      expect(repository.insert).toHaveBeenCalledWith({
        customerId: 'customer-1',
        lines: [
          { productId: '100', quantity: 1 },
          { productId: '103', quantity: 1 },
          { productId: '100', quantity: 1 },
        ],
      });
      expect(stock.subtract).toHaveBeenCalledWith({
        customerId: 'customer-1',
        lines: [
          { id: '620', productId: '100', quantity: 1 },
          { id: '621', productId: '103', quantity: 1 },
          { id: '622', productId: '100', quantity: 1 },
        ],
      });
      expect(readRepository.findOne).toHaveBeenCalledWith({
        orderId: '610',
        customerId: 'customer-1',
      });
      expect(calls).toEqual(['claim', 'lockOnSale', 'insert', 'subtract', 'findOne', 'complete']);
    });

    it('records the placed order in the ledger after the commit and logs it', async () => {
      await placeCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(ledger.appendPlaced).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(ledger.appendPlaced).toHaveBeenCalledWith({
        order: {
          id: '610',
          customerId: 'customer-1',
          createdAt: '2026-01-05T08:00:00.000Z',
          lines: [
            { id: '620', productId: '100', quantity: 1 },
            { id: '621', productId: '103', quantity: 1 },
            { id: '622', productId: '100', quantity: 1 },
          ],
        },
      });
      expect(logger.info).toHaveBeenCalledWith(
        {
          id: '610',
          createdAt: '2026-01-05T08:00:00.000Z',
          customerId: 'customer-1',
          orderProducts: [
            { id: '620', product: { id: '100' } },
            { id: '621', product: { id: '103' } },
            { id: '622', product: { id: '100' } },
          ],
        },
        'Order placed',
      );
    });

    it('answers a replay with the stored response and does nothing else', async () => {
      idempotency.run.mockResolvedValue({ response: { id: '610' }, isReplayed: true });

      const view = await placeCase.execute(command);

      expect(view).toEqual({ id: '610' });
      expect(product.lockOnSale).not.toHaveBeenCalled();
      expect(repository.insert).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { idempotencyKey: 'key-1' },
        'Order placement replayed from the idempotency store',
      );
    });

    it('refuses products that are not on sale before it writes', async () => {
      product.lockOnSale.mockResolvedValue(['100']);

      await expect(placeCase.execute(command)).rejects.toMatchObject({
        code: 'ORDER_PRODUCT_NOT_FOUND',
        details: { missingProductIds: ['103'] },
      });
      expect(repository.insert).not.toHaveBeenCalled();
      expect(stock.subtract).not.toHaveBeenCalled();
    });

    it('announces nothing when the stock refuses the order', async () => {
      stock.subtract.mockRejectedValue(new Error('not enough stock'));

      await expect(placeCase.execute(command)).rejects.toThrow('not enough stock');
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('fails when the order cannot be read back in its transaction', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(placeCase.execute(command)).rejects.toThrow(
        'Order 610 is not readable in its own transaction',
      );
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
