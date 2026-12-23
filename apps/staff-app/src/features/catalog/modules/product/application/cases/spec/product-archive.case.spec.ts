import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductGetOneModel } from '../../../domain';
import {
  ProductLifecycleArchiveOutcomeEnum,
  type IProductLifecyclePort,
  type IProductTransactionPort,
} from '../../../outbound';
import { ProductArchiveCase } from '../product-archive.case';
import type { ProductAccessService } from '../../services/product-access.service';

describe('ProductArchiveCase', () => {
  let accessService: jest.Mocked<Pick<ProductAccessService, 'load'>>;
  let lifecycle: jest.Mocked<IProductLifecyclePort>;
  let transaction: jest.Mocked<IProductTransactionPort>;
  let calls: string[];
  let archiveCase: ProductArchiveCase;

  beforeEach(() => {
    accessService = { load: jest.fn() };
    accessService.load.mockResolvedValue(
      ProductGetOneModel.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.ARCHIVED,
        version: 4,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-03T00:00:00.000Z'),
      }),
    );
    lifecycle = { archive: jest.fn() };
    lifecycle.archive.mockResolvedValue({
      outcome: ProductLifecycleArchiveOutcomeEnum.ARCHIVED,
      currentVersion: 4,
    });
    calls = [];
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    archiveCase = new ProductArchiveCase(
      accessService as unknown as ProductAccessService,
      lifecycle,
      transaction,
    );
  });

  describe('execute', () => {
    it('archives through the status port and answers the product as stored', async () => {
      const view = await archiveCase.execute({ productId: '12', expectedVersion: 3, actorId: '2' });

      expect(lifecycle.archive).toHaveBeenCalledWith({
        productId: '12',
        expectedVersion: 3,
        actorId: '2',
      });
      expect(accessService.load).toHaveBeenCalledWith(
        { productId: '12' },
        ProductGetOneModel.reconstitute,
      );
      expect(lifecycle.archive.mock.invocationCallOrder[0]).toBeLessThan(
        accessService.load.mock.invocationCallOrder[0],
      );
      expect(view).toEqual({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: 'archived',
        version: 4,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      });
    });

    it('archives and reads the product back inside one transaction', async () => {
      lifecycle.archive.mockImplementation(() => {
        calls.push('archive');

        return Promise.resolve({
          outcome: ProductLifecycleArchiveOutcomeEnum.ARCHIVED,
          currentVersion: 4,
        });
      });
      accessService.load.mockImplementation(() => {
        calls.push('load');

        return Promise.resolve(
          ProductGetOneModel.reconstitute({
            id: '12',
            sku: 'SKU-0001',
            name: 'Lamp',
            status: ProductStatusEnum.ARCHIVED,
            version: 4,
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-03T00:00:00.000Z'),
          }),
        );
      });

      await archiveCase.execute({ productId: '12', expectedVersion: 3, actorId: '2' });

      expect(transaction.run).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['begin', 'archive', 'load', 'commit']);
    });

    it('refuses an unknown product with PRODUCT_NOT_FOUND', async () => {
      lifecycle.archive.mockResolvedValue({
        outcome: ProductLifecycleArchiveOutcomeEnum.NOT_FOUND,
        currentVersion: undefined,
      });

      await expect(
        archiveCase.execute({ productId: '99', expectedVersion: undefined, actorId: '2' }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product 99 was not found',
      });
      expect(accessService.load).not.toHaveBeenCalled();
    });

    it('refuses a stale If-Match with PRODUCT_VERSION_MISMATCH and the current version', async () => {
      lifecycle.archive.mockResolvedValue({
        outcome: ProductLifecycleArchiveOutcomeEnum.VERSION_MISMATCH,
        currentVersion: 3,
      });

      await expect(
        archiveCase.execute({ productId: '12', expectedVersion: 2, actorId: '2' }),
      ).rejects.toMatchObject({
        code: 'VERSION_MISMATCH',
        message: 'Product 12: the If-Match version does not match the current version 3',
        details: { currentVersion: 3 },
      });
    });

    it('answers a product that was already archived', async () => {
      lifecycle.archive.mockResolvedValue({
        outcome: ProductLifecycleArchiveOutcomeEnum.ALREADY_ARCHIVED,
        currentVersion: 5,
      });

      const view = await archiveCase.execute({
        productId: '12',
        expectedVersion: undefined,
        actorId: '2',
      });

      expect(view.status).toBe('archived');
    });
  });
});
