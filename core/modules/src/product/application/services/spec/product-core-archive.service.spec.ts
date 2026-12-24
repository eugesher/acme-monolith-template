import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductCoreArchiveService } from '../product-core-archive.service';
import type { IProductSnapshot } from '../../../domain';
import type { IProductCoreCatalogCachePort, IProductCoreLedgerPort } from '../../../outbound';
import type { IProductCoreArchiveWriteCommand, IProductCoreWriteView } from '../../types';
import type { ProductCoreWriteService } from '../product-core-write.service';

describe('ProductCoreArchiveService', () => {
  let calls: string[];
  let command: IProductCoreArchiveWriteCommand;
  let product: IProductSnapshot;
  let writeView: IProductCoreWriteView;
  let writeService: jest.Mocked<Pick<ProductCoreWriteService, 'writeLocked'>>;
  let catalogCache: jest.Mocked<IProductCoreCatalogCachePort>;
  let ledger: jest.Mocked<IProductCoreLedgerPort>;
  let logger: PinoLoggerMock;
  let archiveService: ProductCoreArchiveService;

  beforeEach(() => {
    calls = [];
    command = {
      productId: '12',
      expectedVersion: 3,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId: '2',
    };
    product = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ARCHIVED,
      version: 4,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-03T00:00:00.000Z',
    };
    writeView = {
      previous: { ...product, status: ProductStatusEnum.ACTIVE, version: 3 },
      product,
      isChanged: true,
    };
    writeService = { writeLocked: jest.fn() };
    writeService.writeLocked.mockResolvedValue(writeView);
    catalogCache = { invalidate: jest.fn() };
    catalogCache.invalidate.mockImplementation(() => {
      calls.push('invalidate');

      return Promise.resolve();
    });
    ledger = { appendCreated: jest.fn(), appendPublished: jest.fn(), appendArchived: jest.fn() };
    ledger.appendArchived.mockImplementation(() => {
      calls.push('appendArchived');

      return Promise.resolve();
    });
    logger = makePinoLoggerMock();
    archiveService = new ProductCoreArchiveService(
      writeService as unknown as ProductCoreWriteService,
      catalogCache,
      ledger,
      logger,
    );
  });

  describe('archive', () => {
    it('hands the change over to the write under the lock and answers what it wrote', async () => {
      const mutate = jest.fn();

      const answer = await archiveService.archive(command, mutate);

      expect(answer).toBe(writeView);
      expect(writeService.writeLocked).toHaveBeenCalledWith(command, mutate, expect.any(Function));
      expect(calls).toEqual([]);
    });

    it('announces the archive: clears the customer catalog, records it in the ledger and logs it', async () => {
      await archiveService.archive(command, jest.fn());

      const [, , announce] = writeService.writeLocked.mock.calls[0];

      await announce(writeView);

      expect(calls).toEqual(['invalidate', 'appendArchived']);
      expect(ledger.appendArchived).toHaveBeenCalledWith({
        product,
        previousStatus: 'active',
        actorType: 'staff-user',
        actorId: '2',
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '12', version: 4 }, 'Product archived');
    });

    it('records nothing when the customer catalog could not be cleared', async () => {
      catalogCache.invalidate.mockRejectedValue(new Error('redis is down'));

      await archiveService.archive(command, jest.fn());

      const [, , announce] = writeService.writeLocked.mock.calls[0];

      await expect(announce(writeView)).rejects.toThrow('redis is down');
      expect(ledger.appendArchived).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
