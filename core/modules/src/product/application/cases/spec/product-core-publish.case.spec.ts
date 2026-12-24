import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCorePublishCommand } from '@acme-core/contracts/product';
import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import { ProductAggregate, type IProductSnapshot } from '../../../domain';
import { ProductCorePublishCase } from '../product-core-publish.case';
import type { IProductCoreCatalogCachePort, IProductCoreLedgerPort } from '../../../outbound';
import type { ProductCoreWriteService } from '../../services/product-core-write.service';
import type { IProductCoreWriteView } from '../../types';

describe('ProductCorePublishCase', () => {
  let calls: string[];
  let command: IProductCorePublishCommand;
  let product: IProductSnapshot;
  let writeView: IProductCoreWriteView;
  let writeService: jest.Mocked<Pick<ProductCoreWriteService, 'writeLocked'>>;
  let catalogCache: jest.Mocked<IProductCoreCatalogCachePort>;
  let ledger: jest.Mocked<IProductCoreLedgerPort>;
  let productStock: jest.Mocked<IProductStockCorePort>;
  let logger: PinoLoggerMock;
  let publishCase: ProductCorePublishCase;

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
      status: ProductStatusEnum.ACTIVE,
      version: 4,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-03T00:00:00.000Z',
    };
    writeView = {
      previous: { ...product, status: ProductStatusEnum.DRAFT, version: 3 },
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
    ledger.appendPublished.mockImplementation(() => {
      calls.push('appendPublished');

      return Promise.resolve();
    });
    productStock = { add: jest.fn(), lockIsInStock: jest.fn(), subtract: jest.fn() };
    logger = makePinoLoggerMock();
    publishCase = new ProductCorePublishCase(
      writeService as unknown as ProductCoreWriteService,
      catalogCache,
      ledger,
      productStock,
      logger,
    );
  });

  describe('execute', () => {
    it('answers the product the write under the lock left', async () => {
      const view = await publishCase.execute(command);

      expect(view).toBe(product);
      expect(writeService.writeLocked).toHaveBeenCalledWith(
        { productId: '12', expectedVersion: 3 },
        expect.any(Function),
        expect.any(Function),
      );
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('hands the write a change that publishes a product in stock', async () => {
      const current = ProductAggregate.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.DRAFT,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      productStock.lockIsInStock.mockResolvedValue(true);

      await publishCase.execute(command);

      const [, mutate] = writeService.writeLocked.mock.calls[0];

      await expect(mutate(current)).resolves.toBe(true);
      expect(productStock.lockIsInStock).toHaveBeenCalledWith({ productId: '12' });
      expect(current.toSnapshot().status).toBe('active');
    });

    it('hands the write a change that refuses a product out of stock', async () => {
      const current = ProductAggregate.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.DRAFT,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      productStock.lockIsInStock.mockResolvedValue(false);

      await publishCase.execute(command);

      const [, mutate] = writeService.writeLocked.mock.calls[0];

      await expect(mutate(current)).rejects.toMatchObject({
        code: 'PRODUCT_OUT_OF_STOCK',
        message: 'Product 12 has no stock, restock it before publishing',
      });
    });

    it('announces the publication: clears the customer catalog, records it in the ledger and logs it', async () => {
      await publishCase.execute(command);

      const [, , announce] = writeService.writeLocked.mock.calls[0];

      await announce(writeView);

      expect(calls).toEqual(['invalidate', 'appendPublished']);
      expect(ledger.appendPublished).toHaveBeenCalledWith({
        product,
        previousStatus: 'draft',
        actorType: 'staff-user',
        actorId: '2',
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '12' }, 'Product published');
    });

    it('logs a no-op when the product was on sale already', async () => {
      writeService.writeLocked.mockResolvedValue({
        previous: product,
        product,
        isChanged: false,
      });

      await publishCase.execute(command);

      expect(calls).toEqual([]);
      expect(logger.info).toHaveBeenCalledTimes(1);
      expect(logger.info).toHaveBeenCalledWith({ id: '12' }, 'Product publish was a no-op');
    });
  });
});
