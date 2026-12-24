import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { IProductCoreCreateCommand } from '@acme-core/contracts/product';

import { ProductAggregate } from '../../../domain';
import { ProductCoreCreateCase } from '../product-core-create.case';
import type { IProductCoreLedgerPort, IProductCoreRepositoryPort } from '../../../outbound';

describe('ProductCoreCreateCase', () => {
  let calls: string[];
  let command: IProductCoreCreateCommand;
  let repository: jest.Mocked<IProductCoreRepositoryPort>;
  let ledger: jest.Mocked<IProductCoreLedgerPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let createCase: ProductCoreCreateCase;

  beforeEach(() => {
    calls = [];
    command = {
      sku: 'SKU-0001',
      name: ' Lamp ',
      actorType: ActorTypeEnum.STAFF_USER,
      actorId: '2',
    };
    repository = {
      findOne: jest.fn(),
      lockOne: jest.fn(),
      lockMany: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
    };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(
        ProductAggregate.reconstitute({
          id: '12',
          sku: 'SKU-0001',
          name: 'Lamp',
          status: ProductStatusEnum.DRAFT,
          version: 1,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
      );
    });
    ledger = { appendCreated: jest.fn(), appendPublished: jest.fn(), appendArchived: jest.fn() };
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    createCase = new ProductCoreCreateCase(repository, ledger, transaction, logger);
  });

  describe('execute', () => {
    it('stores a draft in one transaction and answers the stored product', async () => {
      const view = await createCase.execute(command);

      expect(repository.insert).toHaveBeenCalledWith({
        sku: 'SKU-0001',
        name: 'Lamp',
        status: 'draft',
      });
      expect(calls).toEqual(['begin', 'insert', 'commit']);
      expect(view).toEqual({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: 'draft',
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
    });

    it('records the creation in the ledger after the commit and logs it', async () => {
      const view = await createCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(ledger.appendCreated).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(ledger.appendCreated).toHaveBeenCalledWith({
        product: view,
        actorType: 'staff-user',
        actorId: '2',
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '12', sku: 'SKU-0001' }, 'Product created');
    });

    it('refuses a taken sku with PRODUCT_SKU_TAKEN and announces nothing', async () => {
      repository.insert.mockResolvedValue(null);

      await expect(createCase.execute(command)).rejects.toMatchObject({
        code: 'PRODUCT_SKU_TAKEN',
        message: 'Product sku SKU-0001 is already registered',
      });
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('refuses a malformed sku before it writes', async () => {
      await expect(createCase.execute({ ...command, sku: 'sku' })).rejects.toMatchObject({
        code: 'PRODUCT_SKU_INVALID',
      });
      expect(repository.insert).not.toHaveBeenCalled();
    });
  });
});
