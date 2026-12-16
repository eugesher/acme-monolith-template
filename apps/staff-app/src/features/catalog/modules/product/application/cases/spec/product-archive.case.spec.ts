import { ProductStatusEnum } from '@acme-libs/kernel';

import { ProductGetOneModel } from '../../../domain';
import {
  ProductStatusArchiveOutcomeEnum,
  type IProductStatusPort,
  type IProductTransactionPort,
} from '../../../outbound';
import { ProductArchiveCase } from '../product-archive.case';
import type { ProductAccessService } from '../../services/product-access.service';

describe('ProductArchiveCase', () => {
  let accessService: jest.Mocked<Pick<ProductAccessService, 'load'>>;
  let status: jest.Mocked<IProductStatusPort>;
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
    status = { archive: jest.fn() };
    status.archive.mockResolvedValue({
      outcome: ProductStatusArchiveOutcomeEnum.ARCHIVED,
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
      status,
      transaction,
    );
  });

  describe('execute', () => {
    it('archives through the status port and answers the product as stored', async () => {
      const view = await archiveCase.execute({ productId: '12', expectedVersion: 3, actorId: '2' });

      expect(status.archive).toHaveBeenCalledWith({
        productId: '12',
        expectedVersion: 3,
        actorId: '2',
      });
      expect(accessService.load).toHaveBeenCalledWith(
        { productId: '12' },
        ProductGetOneModel.reconstitute,
      );
      expect(status.archive.mock.invocationCallOrder[0]).toBeLessThan(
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
      status.archive.mockImplementation(() => {
        calls.push('archive');

        return Promise.resolve({
          outcome: ProductStatusArchiveOutcomeEnum.ARCHIVED,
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
      status.archive.mockResolvedValue({
        outcome: ProductStatusArchiveOutcomeEnum.NOT_FOUND,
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
      status.archive.mockResolvedValue({
        outcome: ProductStatusArchiveOutcomeEnum.VERSION_MISMATCH,
        currentVersion: 3,
      });

      await expect(
        archiveCase.execute({ productId: '12', expectedVersion: 2, actorId: '2' }),
      ).rejects.toMatchObject({
        code: 'VERSION_MISMATCH',
        message: 'Product 12: If-Match version 2 does not match the current version 3',
        details: { currentVersion: 3 },
      });
    });

    it('refuses an archived product with PRODUCT_ALREADY_ARCHIVED', async () => {
      status.archive.mockResolvedValue({
        outcome: ProductStatusArchiveOutcomeEnum.ALREADY_ARCHIVED,
        currentVersion: 5,
      });

      await expect(
        archiveCase.execute({ productId: '12', expectedVersion: undefined, actorId: '2' }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_ALREADY_ARCHIVED',
        message: 'Product 12 is already archived',
      });
    });
  });
});
