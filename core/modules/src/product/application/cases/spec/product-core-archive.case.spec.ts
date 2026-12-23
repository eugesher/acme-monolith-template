import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductCoreArchiveCase } from '../product-core-archive.case';
import type {
  IProductCoreArchiveRepositoryPort,
  IProductCoreCatalogCachePort,
  IProductCoreLedgerPort,
  IProductCoreTransactionPort,
} from '../../../outbound';

describe('ProductCoreArchiveCase', () => {
  let calls: string[];
  let hooks: (() => Promise<void>)[];
  let repository: jest.Mocked<IProductCoreArchiveRepositoryPort>;
  let catalogCache: jest.Mocked<IProductCoreCatalogCachePort>;
  let ledger: jest.Mocked<IProductCoreLedgerPort>;
  let transaction: jest.Mocked<IProductCoreTransactionPort>;
  let logger: PinoLoggerMock;
  let archiveCase: ProductCoreArchiveCase;

  beforeEach(() => {
    calls = [];
    hooks = [];
    repository = { lockOne: jest.fn(), update: jest.fn(), findOne: jest.fn() };
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve({
        id: '12',
        sku: 'SKU-0001',
        status: ProductStatusEnum.ACTIVE,
        version: 3,
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });
    });
    repository.update.mockImplementation(() => {
      calls.push('update');

      return Promise.resolve();
    });
    repository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve({
        id: '12',
        sku: 'SKU-0001',
        status: ProductStatusEnum.ARCHIVED,
        version: 4,
        updatedAt: new Date('2026-01-05T08:00:00.000Z'),
      });
    });
    catalogCache = { invalidate: jest.fn() };
    catalogCache.invalidate.mockImplementation(() => {
      calls.push('invalidate');

      return Promise.resolve();
    });
    ledger = { appendArchived: jest.fn() };
    ledger.appendArchived.mockImplementation(() => {
      calls.push('appendArchived');

      return Promise.resolve();
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      for (const hook of hooks) {
        await hook();
      }

      return result;
    });
    transaction.afterCommit.mockImplementation((hook) => hooks.push(hook));
    logger = makePinoLoggerMock();
    archiveCase = new ProductCoreArchiveCase(repository, catalogCache, ledger, transaction, logger);
  });

  describe('execute', () => {
    it('archives the locked product, bumps its version and answers archived', async () => {
      const view = await archiveCase.execute({
        productId: '12',
        expectedVersion: 3,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(view).toEqual({ outcome: 'archived', currentVersion: 4 });
      expect(repository.lockOne).toHaveBeenCalledWith('12');
      expect(repository.update).toHaveBeenCalledWith({
        id: '12',
        versionAsRead: 3,
        status: 'archived',
        version: 4,
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '12', version: 4 }, 'Product archived');
    });

    it('drops the cached catalog and records the archive at the time of the update only after the commit', async () => {
      await archiveCase.execute({
        productId: '12',
        expectedVersion: undefined,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(calls).toEqual([
        'begin',
        'lockOne',
        'update',
        'findOne',
        'commit',
        'invalidate',
        'appendArchived',
      ]);
      expect(repository.findOne).toHaveBeenCalledWith('12');
      expect(ledger.appendArchived).toHaveBeenCalledWith({
        subjectId: '12',
        version: 4,
        actorType: 'staff-user',
        actorId: '2',
        occurredAt: '2026-01-05T08:00:00.000Z',
        payload: { sku: 'SKU-0001', previousStatus: 'active' },
      });
    });

    it('answers not-found for an unknown product and writes nothing', async () => {
      repository.lockOne.mockResolvedValue(null);

      const view = await archiveCase.execute({
        productId: '99',
        expectedVersion: undefined,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(view).toEqual({ outcome: 'not-found', currentVersion: undefined });
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('answers version-mismatch with the current version for a stale expected version', async () => {
      const view = await archiveCase.execute({
        productId: '12',
        expectedVersion: 2,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(view).toEqual({ outcome: 'version-mismatch', currentVersion: 3 });
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('answers already-archived for an archived product, announces nothing and logs a no-op', async () => {
      repository.lockOne.mockResolvedValue({
        id: '12',
        sku: 'SKU-0001',
        status: ProductStatusEnum.ARCHIVED,
        version: 5,
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      const view = await archiveCase.execute({
        productId: '12',
        expectedVersion: undefined,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(view).toEqual({ outcome: 'already-archived', currentVersion: 5 });
      expect(repository.update).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '12', version: 5 },
        'Product archive was a no-op',
      );
    });
  });
});
