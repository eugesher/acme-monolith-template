import { ProductStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { ProductPublishModel } from '../../../domain';
import { ProductPublishCase } from '../product-publish.case';
import type {
  IProductCatalogCachePort,
  IProductInventoryPort,
  IProductLedgerPort,
} from '../../../outbound';
import type { ProductWriteService } from '../../services/product-write.service';

describe('ProductPublishCase', () => {
  let writeService: jest.Mocked<Pick<ProductWriteService, 'write'>>;
  let catalogCache: jest.Mocked<IProductCatalogCachePort>;
  let inventory: jest.Mocked<IProductInventoryPort>;
  let ledger: jest.Mocked<IProductLedgerPort>;
  let logger: PinoLoggerMock;
  let publishCase: ProductPublishCase;

  beforeEach(() => {
    writeService = { write: jest.fn() };
    writeService.write.mockResolvedValue({
      product: ProductPublishModel.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.ACTIVE,
        version: 2,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-03T00:00:00.000Z'),
      }),
      answer: ProductStatusEnum.DRAFT,
    });
    catalogCache = { invalidate: jest.fn() };
    catalogCache.invalidate.mockResolvedValue(undefined);
    inventory = { lock: jest.fn() };
    ledger = { appendCreated: jest.fn(), appendPublished: jest.fn() };
    ledger.appendPublished.mockResolvedValue(undefined);
    logger = makePinoLoggerMock();
    publishCase = new ProductPublishCase(
      writeService as unknown as ProductWriteService,
      catalogCache,
      inventory,
      ledger,
      logger,
    );
  });

  describe('execute', () => {
    it('publishes, records the publication of the stored product in the ledger and answers it', async () => {
      const view = await publishCase.execute({ productId: '12', expectedVersion: 1, actorId: '2' });

      expect(writeService.write).toHaveBeenCalledWith(
        { productId: '12', expectedVersion: 1 },
        ProductPublishModel.reconstitute,
        expect.any(Function),
        expect.any(Function),
      );
      expect(ledger.appendPublished).toHaveBeenCalledWith({
        subjectId: '12',
        version: 2,
        actorId: '2',
        occurredAt: '2026-01-03T00:00:00.000Z',
        payload: { sku: 'SKU-0001', previousStatus: 'draft' },
      });
      expect(view).toEqual({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: 'active',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '12' }, 'Product published');
    });

    it('clears no cache, records nothing and logs a no-op when the product was already active', async () => {
      writeService.write.mockResolvedValue({
        product: ProductPublishModel.reconstitute({
          id: '12',
          sku: 'SKU-0001',
          name: 'Lamp',
          status: ProductStatusEnum.ACTIVE,
          version: 2,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-03T00:00:00.000Z'),
        }),
        answer: undefined,
      });

      const view = await publishCase.execute({ productId: '12', expectedVersion: 2, actorId: '2' });

      expect(view.status).toBe('active');
      expect(catalogCache.invalidate).not.toHaveBeenCalled();
      expect(ledger.appendPublished).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith({ id: '12' }, 'Product publish was a no-op');
    });

    it('invalidates the customer catalog after the write and before the ledger', async () => {
      await publishCase.execute({ productId: '12', expectedVersion: undefined, actorId: '2' });

      expect(catalogCache.invalidate).toHaveBeenCalledTimes(1);
      expect(writeService.write.mock.invocationCallOrder[0]).toBeLessThan(
        catalogCache.invalidate.mock.invocationCallOrder[0],
      );
      expect(catalogCache.invalidate.mock.invocationCallOrder[0]).toBeLessThan(
        ledger.appendPublished.mock.invocationCallOrder[0],
      );
    });

    it('invalidates nothing when the write fails', async () => {
      writeService.write.mockRejectedValue(new Error('PRODUCT_NOT_FOUND'));

      await expect(
        publishCase.execute({ productId: '12', expectedVersion: undefined, actorId: '2' }),
      ).rejects.toThrow('PRODUCT_NOT_FOUND');
      expect(catalogCache.invalidate).not.toHaveBeenCalled();
      expect(ledger.appendPublished).not.toHaveBeenCalled();
    });

    it('stops at a failed invalidation before the ledger', async () => {
      catalogCache.invalidate.mockRejectedValue(new Error('redis is down'));

      await expect(
        publishCase.execute({ productId: '12', expectedVersion: undefined, actorId: '2' }),
      ).rejects.toThrow('redis is down');
      expect(ledger.appendPublished).not.toHaveBeenCalled();
    });

    it('hands the write service a change that publishes the product and answers the status it left', async () => {
      const product = ProductPublishModel.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.DRAFT,
        version: 1,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      await publishCase.execute({ productId: '12', expectedVersion: 1, actorId: '2' });

      const [, , mutate] = writeService.write.mock.calls[0] as [
        unknown,
        unknown,
        (product: ProductPublishModel) => unknown,
        unknown?,
      ];

      const answer = mutate(product);

      expect(product.toSnapshot().status).toBe('active');
      expect(answer).toBe('draft');
    });

    it('hands the write service a step after the update that passes a product in stock', async () => {
      inventory.lock.mockResolvedValue([{ productId: '12', quantity: 1 }]);
      await publishCase.execute({ productId: '12', expectedVersion: 1, actorId: '2' });

      const [, , , afterUpdate] = writeService.write.mock.calls[0] as unknown as [
        unknown,
        unknown,
        unknown,
        () => Promise<void>,
      ];

      await expect(afterUpdate()).resolves.toBeUndefined();
      expect(inventory.lock).toHaveBeenCalledWith({ productIds: ['12'] });
    });

    it.each([0, -1])(
      'hands the write service a step after the update that refuses a product with %i units',
      async (quantity) => {
        inventory.lock.mockResolvedValue([{ productId: '12', quantity }]);
        await publishCase.execute({ productId: '12', expectedVersion: 1, actorId: '2' });

        const [, , , afterUpdate] = writeService.write.mock.calls[0] as unknown as [
          unknown,
          unknown,
          unknown,
          () => Promise<void>,
        ];

        await expect(afterUpdate()).rejects.toMatchObject({
          code: 'PRODUCT_OUT_OF_STOCK',
          message: 'Product 12 has no stock, restock it before publishing',
        });
      },
    );
  });
});
