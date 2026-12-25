import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { IIdempotencyCorePort } from '@acme-core/contracts/idempotency';
import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import { ProductStockAddCase } from '../product-stock-add.case';
import type { IProductStockAddCommand } from '../../types';

describe('ProductStockAddCase', () => {
  let command: IProductStockAddCommand;
  let idempotency: jest.Mocked<IIdempotencyCorePort>;
  let productStock: jest.Mocked<IProductStockCorePort>;
  let logger: PinoLoggerMock;
  let addCase: ProductStockAddCase;

  beforeEach(() => {
    command = { productId: '12', quantity: 5, actorId: 'staff-1', idempotencyKey: 'key-1' };
    idempotency = { run: jest.fn(), purge: jest.fn() };
    idempotency.run.mockImplementation(async (_command, work) => ({
      response: await work(),
      isReplayed: false,
    }));
    productStock = { add: jest.fn(), lockIsInStock: jest.fn(), subtract: jest.fn() };
    productStock.add.mockResolvedValue({ productId: '12', onHand: 15 });
    logger = makePinoLoggerMock();
    addCase = new ProductStockAddCase(idempotency, productStock, logger);
  });

  describe('execute', () => {
    it('adds the units to the stock under the idempotency key of the staff user', async () => {
      const view = await addCase.execute(command);

      expect(view).toEqual({ productId: '12', onHand: 15 });
      expect(idempotency.run).toHaveBeenCalledWith(
        {
          actorType: 'staff-user',
          actorId: 'staff-1',
          key: 'key-1',
          body: { productId: '12', quantity: 5 },
        },
        expect.any(Function),
      );
      expect(productStock.add).toHaveBeenCalledWith({
        productId: '12',
        quantity: 5,
        actorType: 'staff-user',
        actorId: 'staff-1',
      });
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('answers a replay with the stored response, adds nothing and logs it', async () => {
      idempotency.run.mockResolvedValue({
        response: { productId: '12', onHand: 10 },
        isReplayed: true,
      });

      const view = await addCase.execute(command);

      expect(view).toEqual({ productId: '12', onHand: 10 });
      expect(productStock.add).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { idempotencyKey: 'key-1' },
        'Product restock replayed from the idempotency store',
      );
    });

    it('passes a refusal of the stock through', async () => {
      productStock.add.mockRejectedValue(new Error('unknown product'));

      await expect(addCase.execute(command)).rejects.toThrow('unknown product');
    });
  });
});
