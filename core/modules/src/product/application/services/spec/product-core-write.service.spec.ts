import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { ProductAggregate, type IProductReconstitute } from '../../../domain';
import { ProductCoreWriteService } from '../product-core-write.service';
import type { IProductCoreRepositoryPort } from '../../../outbound';

describe('ProductCoreWriteService', () => {
  let calls: string[];
  let record: IProductReconstitute;
  let changedRecord: IProductReconstitute;
  let repository: jest.Mocked<IProductCoreRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let announce: jest.Mock;
  let writeService: ProductCoreWriteService;

  beforeEach(() => {
    calls = [];
    record = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 3,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    changedRecord = {
      ...record,
      name: 'Desk lamp',
      version: 4,
      updatedAt: new Date('2026-01-03T00:00:00.000Z'),
    };
    repository = {
      findOne: jest.fn(),
      lockOne: jest.fn(),
      lockMany: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
    };
    repository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve(ProductAggregate.reconstitute(record));
    });
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(ProductAggregate.reconstitute(record));
    });
    repository.update.mockImplementation(() => {
      calls.push('update');

      return Promise.resolve(ProductAggregate.reconstitute(changedRecord));
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    announce = jest.fn().mockResolvedValue(undefined);
    writeService = new ProductCoreWriteService(repository, transaction, logger);
  });

  describe('write', () => {
    it('reads the product, then writes the change in a transaction and answers both states', async () => {
      const writeView = await writeService.write(
        { productId: '12', expectedVersion: undefined },
        (product) => product.update({ name: 'Desk lamp' }),
        announce,
      );

      expect(calls).toEqual(['findOne', 'begin', 'update', 'commit']);
      expect(repository.update.mock.calls[0][0].toSnapshot()).toMatchObject({
        name: 'Desk lamp',
        version: 3,
      });
      expect(writeView.isChanged).toBe(true);
      expect(writeView.previous).toMatchObject({ name: 'Lamp', version: 3 });
      expect(writeView.product).toMatchObject({
        name: 'Desk lamp',
        version: 4,
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
    });

    it('announces the change only after the commit', async () => {
      const writeView = await writeService.write(
        { productId: '12', expectedVersion: undefined },
        (product) => product.update({ name: 'Desk lamp' }),
        announce,
      );

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(announce).not.toHaveBeenCalled();

      await hook();

      expect(announce).toHaveBeenCalledWith(writeView);
    });

    it('writes and announces nothing when nothing changed', async () => {
      const writeView = await writeService.write(
        { productId: '12', expectedVersion: 3 },
        (product) => product.update({ name: 'Lamp' }),
        announce,
      );

      expect(writeView.isChanged).toBe(false);
      expect(writeView.product).toEqual(writeView.previous);
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('repeats a lost race on a fresh read and announces once', async () => {
      repository.update.mockResolvedValueOnce(null);

      const writeView = await writeService.write(
        { productId: '12', expectedVersion: undefined },
        (product) => product.update({ name: 'Desk lamp' }),
        announce,
      );

      expect(writeView.isChanged).toBe(true);
      expect(calls).toEqual([
        'findOne',
        'begin',
        'commit',
        'findOne',
        'findOne',
        'begin',
        'update',
        'commit',
      ]);
      expect(transaction.afterCommit).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '12', version: 3, attempt: 1, maxAttempts: 5 },
        'Product write conflict — retrying with a fresh read',
      );
    });

    it('refuses with VERSION_CONFLICT after five lost races and logs a warning', async () => {
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.write(
          { productId: '12', expectedVersion: undefined },
          (product) => product.update({ name: 'Desk lamp' }),
          announce,
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_CONFLICT',
        message: 'Product 12 write lost the optimistic race after 5 attempts',
        details: { currentVersion: 3 },
      });
      expect(repository.update).toHaveBeenCalledTimes(5);
      expect(logger.warn).toHaveBeenCalledWith(
        { id: '12', attempts: 5, maxAttempts: 5 },
        'Product write conflict exhausted retry budget',
      );
    });

    it('makes one attempt for an expected version and refuses a lost race with VERSION_MISMATCH', async () => {
      repository.findOne
        .mockResolvedValueOnce(ProductAggregate.reconstitute(record))
        .mockResolvedValueOnce(ProductAggregate.reconstitute(changedRecord));
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.write(
          { productId: '12', expectedVersion: 3 },
          (product) => product.update({ name: 'Floor lamp' }),
          announce,
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_MISMATCH',
        message: 'Product 12: the If-Match version does not match the current version 4',
        details: { currentVersion: 4 },
      });
      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    it('refuses an expected version that is not the current one before it changes anything', async () => {
      const mutate = jest.fn();

      await expect(
        writeService.write({ productId: '12', expectedVersion: 2 }, mutate, announce),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(mutate).not.toHaveBeenCalled();
      expect(transaction.run).not.toHaveBeenCalled();
    });

    it('refuses an unknown product with PRODUCT_NOT_FOUND', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(
        writeService.write({ productId: '999', expectedVersion: undefined }, jest.fn(), announce),
      ).rejects.toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
    });

    it('refuses with PRODUCT_NOT_FOUND when the product is gone after a lost race', async () => {
      repository.findOne
        .mockResolvedValueOnce(ProductAggregate.reconstitute(record))
        .mockResolvedValueOnce(null);
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.write(
          { productId: '12', expectedVersion: undefined },
          (product) => product.update({ name: 'Desk lamp' }),
          announce,
        ),
      ).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    it('does not repeat a refusal of the product itself', async () => {
      await expect(
        writeService.write(
          { productId: '12', expectedVersion: undefined },
          (product) => product.update({ name: ' ' }),
          announce,
        ),
      ).rejects.toMatchObject({ code: 'PRODUCT_NAME_INVALID' });
      expect(calls).toEqual(['findOne', 'begin']);
    });
  });

  describe('writeLocked', () => {
    it('locks the product before it changes it, all in one transaction', async () => {
      const writeView = await writeService.writeLocked(
        { productId: '12', expectedVersion: 3 },
        (product) => product.archive(),
        announce,
      );

      expect(calls).toEqual(['begin', 'lockOne', 'update', 'commit']);
      expect(repository.lockOne).toHaveBeenCalledWith('12');
      expect(repository.update.mock.calls[0][0].toSnapshot().status).toBe('archived');
      expect(writeView.isChanged).toBe(true);
    });

    it('waits for a change that needs an answer of its own', async () => {
      const writeView = await writeService.writeLocked(
        { productId: '12', expectedVersion: undefined },
        (product) => Promise.resolve(product.archive()),
        announce,
      );

      expect(writeView.isChanged).toBe(true);
    });

    it('announces the change only after the commit', async () => {
      const writeView = await writeService.writeLocked(
        { productId: '12', expectedVersion: undefined },
        (product) => product.archive(),
        announce,
      );

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(announce).not.toHaveBeenCalled();

      await hook();

      expect(announce).toHaveBeenCalledWith(writeView);
    });

    it('refuses an expected version that is not the locked one before it changes anything', async () => {
      const mutate = jest.fn();

      await expect(
        writeService.writeLocked({ productId: '12', expectedVersion: 2 }, mutate, announce),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(mutate).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('refuses an unknown product with PRODUCT_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(
        writeService.writeLocked(
          { productId: '999', expectedVersion: undefined },
          jest.fn(),
          announce,
        ),
      ).rejects.toMatchObject({ code: 'PRODUCT_NOT_FOUND' });
    });

    it('fails when a locked product was changed by somebody else', async () => {
      repository.update.mockResolvedValue(null);

      await expect(
        writeService.writeLocked(
          { productId: '12', expectedVersion: undefined },
          (product) => product.archive(),
          announce,
        ),
      ).rejects.toThrow('Product 12 changed under its own lock');
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
