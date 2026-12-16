import { ProductStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import {
  ProductCreateInsertOutcomeEnum,
  type IProductCreateRepositoryPort,
} from '../../../outbound';
import { ProductCreateCase } from '../product-create.case';
import type { IProductLedgerPort, IProductTransactionPort } from '../../../outbound';

describe('ProductCreateCase', () => {
  let repository: jest.Mocked<IProductCreateRepositoryPort>;
  let ledger: jest.Mocked<IProductLedgerPort>;
  let transaction: jest.Mocked<IProductTransactionPort>;
  let calls: string[];
  let logger: PinoLoggerMock;
  let createCase: ProductCreateCase;

  beforeEach(() => {
    repository = { insert: jest.fn(), findInserted: jest.fn() };
    repository.insert.mockResolvedValue({
      outcome: ProductCreateInsertOutcomeEnum.INSERTED,
      id: '12',
    });
    repository.findInserted.mockResolvedValue({
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.DRAFT,
      version: 1,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });
    ledger = { appendCreated: jest.fn(), appendPublished: jest.fn() };
    ledger.appendCreated.mockResolvedValue(undefined);
    logger = makePinoLoggerMock();
    calls = [];
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    createCase = new ProductCreateCase(repository, ledger, transaction, logger);
  });

  describe('execute', () => {
    it('creates a draft and answers the stored row', async () => {
      const view = await createCase.execute({ sku: 'SKU-0001', name: 'Lamp', actorId: '2' });

      expect(repository.insert).toHaveBeenCalledWith({
        sku: 'SKU-0001',
        name: 'Lamp',
        status: 'draft',
        version: 1,
      });
      expect(repository.findInserted).toHaveBeenCalledWith('12');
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

    it('inserts and reads the product back inside one transaction and enqueues the record after the commit', async () => {
      repository.insert.mockImplementation(() => {
        calls.push('insert');

        return Promise.resolve({ outcome: ProductCreateInsertOutcomeEnum.INSERTED, id: '12' });
      });
      repository.findInserted.mockImplementation(() => {
        calls.push('findInserted');

        return Promise.resolve({
          id: '12',
          sku: 'SKU-0001',
          name: 'Lamp',
          status: ProductStatusEnum.DRAFT,
          version: 1,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        });
      });
      ledger.appendCreated.mockImplementation(() => {
        calls.push('appendCreated');

        return Promise.resolve();
      });

      await createCase.execute({ sku: 'SKU-0001', name: 'Lamp', actorId: '2' });

      expect(transaction.run).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['begin', 'insert', 'findInserted', 'commit', 'appendCreated']);
    });

    it('enqueues the creation record under the stored id and logs it', async () => {
      await createCase.execute({ sku: 'SKU-0001', name: 'Lamp', actorId: '2' });

      expect(ledger.appendCreated).toHaveBeenCalledWith({
        subjectId: '12',
        actorId: '2',
        occurredAt: '2026-01-01T00:00:00.000Z',
        payload: { sku: 'SKU-0001', name: 'Lamp' },
      });
      expect(repository.findInserted.mock.invocationCallOrder[0]).toBeLessThan(
        ledger.appendCreated.mock.invocationCallOrder[0],
      );
      expect(logger.info).toHaveBeenCalledWith({ id: '12', sku: 'SKU-0001' }, 'Product created');
    });

    it('refuses a taken sku with PRODUCT_SKU_TAKEN', async () => {
      repository.insert.mockResolvedValue({ outcome: ProductCreateInsertOutcomeEnum.DUPLICATE });

      await expect(
        createCase.execute({ sku: 'SKU-0001', name: 'Lamp', actorId: '2' }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_SKU_TAKEN',
        message: 'Product sku SKU-0001 is already registered',
      });
      expect(repository.findInserted).not.toHaveBeenCalled();
      expect(ledger.appendCreated).not.toHaveBeenCalled();
    });
  });
});
