import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductAggregate, type IProductSnapshot } from '../../../domain';
import { ProductCoreUpdateCase } from '../product-core-update.case';
import type { IProductCoreCatalogCachePort } from '../../../outbound';
import type { ProductCoreWriteService } from '../../services/product-core-write.service';
import type { IProductCoreWriteView } from '../../types';

describe('ProductCoreUpdateCase', () => {
  let product: IProductSnapshot;
  let writeView: IProductCoreWriteView;
  let writeService: jest.Mocked<Pick<ProductCoreWriteService, 'write'>>;
  let catalogCache: jest.Mocked<IProductCoreCatalogCachePort>;
  let logger: PinoLoggerMock;
  let updateCase: ProductCoreUpdateCase;

  beforeEach(() => {
    product = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Desk lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 4,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-03T00:00:00.000Z',
    };
    writeView = { previous: { ...product, name: 'Lamp', version: 3 }, product, isChanged: true };
    writeService = { write: jest.fn() };
    writeService.write.mockResolvedValue(writeView);
    catalogCache = { invalidate: jest.fn() };
    logger = makePinoLoggerMock();
    updateCase = new ProductCoreUpdateCase(
      writeService as unknown as ProductCoreWriteService,
      catalogCache,
      logger,
    );
  });

  describe('execute', () => {
    it('answers the product the write left', async () => {
      const view = await updateCase.execute({
        productId: '12',
        name: 'Desk lamp',
        expectedVersion: 3,
      });

      expect(view).toBe(product);
      expect(writeService.write).toHaveBeenCalledWith(
        { productId: '12', expectedVersion: 3 },
        expect.any(Function),
        expect.any(Function),
      );
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('hands the write a change that renames the product', async () => {
      const current = ProductAggregate.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.ACTIVE,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      await updateCase.execute({ productId: '12', name: 'Desk lamp', expectedVersion: 3 });

      const [, mutate] = writeService.write.mock.calls[0];

      expect(mutate(current)).toBe(true);
      expect(current.toSnapshot().name).toBe('Desk lamp');
    });

    it('announces the update: clears the customer catalog, then logs it', async () => {
      await updateCase.execute({ productId: '12', name: 'Desk lamp', expectedVersion: 3 });

      const [, , announce] = writeService.write.mock.calls[0];

      await announce(writeView);

      expect(catalogCache.invalidate).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith({ id: '12', version: 4 }, 'Product updated');
    });

    it('logs a no-op when nothing changed', async () => {
      writeService.write.mockResolvedValue({ previous: product, product, isChanged: false });

      await updateCase.execute({ productId: '12', name: undefined, expectedVersion: undefined });

      expect(catalogCache.invalidate).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '12', version: 4 },
        'Product update was a no-op',
      );
    });
  });
});
