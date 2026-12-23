import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductUpdateModel, type IProductReconstitute } from '../../../domain';
import { ProductWriteService } from '../product-write.service';
import type { IProductTransactionPort, IProductWriteRepositoryPort } from '../../../outbound';
import type { ProductAccessService } from '../product-access.service';

describe('ProductWriteService', () => {
  let calls: string[];
  let accessService: jest.Mocked<Pick<ProductAccessService, 'load'>>;
  let repository: jest.Mocked<IProductWriteRepositoryPort>;
  let transaction: jest.Mocked<IProductTransactionPort>;
  let logger: PinoLoggerMock;
  let service: ProductWriteService;

  beforeEach(() => {
    calls = [];
    accessService = { load: jest.fn() };
    accessService.load
      .mockImplementation(
        (_command: unknown, reconstitute: (record: IProductReconstitute) => unknown) => {
          calls.push('load');

          return Promise.resolve(
            reconstitute({
              id: '12',
              sku: 'SKU-0001',
              name: 'Desk lamp',
              status: ProductStatusEnum.ACTIVE,
              version: 4,
              createdAt: new Date('2026-01-01T00:00:00.000Z'),
              updatedAt: new Date('2026-01-03T00:00:00.000Z'),
            }),
          );
        },
      )
      .mockImplementationOnce(
        (_command: unknown, reconstitute: (record: IProductReconstitute) => unknown) => {
          calls.push('load');

          return Promise.resolve(
            reconstitute({
              id: '12',
              sku: 'SKU-0001',
              name: 'Lamp',
              status: ProductStatusEnum.ACTIVE,
              version: 3,
              createdAt: new Date('2026-01-01T00:00:00.000Z'),
              updatedAt: new Date('2026-01-01T00:00:00.000Z'),
            }),
          );
        },
      );
    repository = { update: jest.fn() };
    repository.update.mockImplementation(() => {
      calls.push('update');

      return Promise.resolve(true);
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    service = new ProductWriteService(
      accessService as unknown as ProductAccessService,
      repository,
      transaction,
      5,
      logger,
    );
  });

  describe('write', () => {
    it('saves the change against the version as read and answers the stored product with the answer of the change', async () => {
      const written = await service.write(
        { productId: '12', expectedVersion: undefined },
        ProductUpdateModel.reconstitute,
        (product) => product.update({ name: 'Desk lamp' }),
      );

      expect(accessService.load).toHaveBeenNthCalledWith(
        1,
        { productId: '12' },
        ProductUpdateModel.reconstitute,
      );
      expect(repository.update).toHaveBeenCalledWith({
        id: '12',
        versionAsRead: 3,
        name: 'Desk lamp',
        status: 'active',
        version: 4,
      });
      expect(accessService.load).toHaveBeenNthCalledWith(
        2,
        { productId: '12' },
        ProductUpdateModel.reconstitute,
      );
      expect(written.product.toSnapshot().updatedAt).toBe('2026-01-03T00:00:00.000Z');
      expect(written.answer).toBe(true);
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('updates, runs the step after the update and reads the product back inside one transaction', async () => {
      const afterUpdate = jest.fn();

      afterUpdate.mockImplementation(() => {
        calls.push('afterUpdate');

        return Promise.resolve();
      });

      await service.write(
        { productId: '12', expectedVersion: undefined },
        ProductUpdateModel.reconstitute,
        (product) => product.update({ name: 'Desk lamp' }),
        afterUpdate,
      );

      const [[changedProduct]] = afterUpdate.mock.calls as [[ProductUpdateModel]];

      expect(transaction.run).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['load', 'begin', 'update', 'afterUpdate', 'load', 'commit']);
      expect(changedProduct.version).toBe(4);
    });

    it('rolls back when the step after the update refuses', async () => {
      await expect(
        service.write(
          { productId: '12', expectedVersion: undefined },
          ProductUpdateModel.reconstitute,
          (product) => product.update({ name: 'Desk lamp' }),
          () => Promise.reject(new Error('refused')),
        ),
      ).rejects.toThrow('refused');
      expect(calls).toEqual(['load', 'begin', 'update']);
    });

    it('skips the step after the update when the write lost the race', async () => {
      const afterUpdate = jest.fn();

      repository.update.mockResolvedValue(false);

      await expect(
        service.write(
          { productId: '12', expectedVersion: 3 },
          ProductUpdateModel.reconstitute,
          (product) => product.update({ name: 'Desk lamp' }),
          afterUpdate,
        ),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH' });
      expect(afterUpdate).not.toHaveBeenCalled();
    });

    it('writes nothing when the change leaves the version as read', async () => {
      const afterUpdate = jest.fn();
      const written = await service.write(
        { productId: '12', expectedVersion: 3 },
        ProductUpdateModel.reconstitute,
        (product) => product.update({ name: 'Lamp' }),
        afterUpdate,
      );

      expect(calls).toEqual(['load']);
      expect(afterUpdate).not.toHaveBeenCalled();
      expect(written.product.version).toBe(3);
      expect(written.answer).toBe(false);
    });

    it('retries a lost race with a fresh read and logs the retry', async () => {
      repository.update.mockResolvedValueOnce(false);

      const written = await service.write(
        { productId: '12', expectedVersion: undefined },
        ProductUpdateModel.reconstitute,
        (product) => product.update({ name: 'Third name' }),
      );

      expect(transaction.run).toHaveBeenCalledTimes(2);
      expect(repository.update).toHaveBeenCalledTimes(2);
      expect(repository.update).toHaveBeenLastCalledWith(
        expect.objectContaining({ versionAsRead: 4, version: 5 }),
      );
      expect(written.answer).toBe(true);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '12', version: 4, attempt: 1, maxAttempts: 5 },
        'Product write conflict — retrying with a fresh read',
      );
    });

    it('refuses with VERSION_CONFLICT once the budget is spent and logs a warning', async () => {
      repository.update.mockResolvedValue(false);

      await expect(
        service.write(
          { productId: '12', expectedVersion: undefined },
          ProductUpdateModel.reconstitute,
          (product) => product.update({ name: 'Third name' }),
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_CONFLICT',
        message: 'Product 12 write lost the optimistic race after 5 attempts',
        details: { currentVersion: 4 },
      });
      expect(repository.update).toHaveBeenCalledTimes(5);
      expect(logger.warn).toHaveBeenCalledWith(
        { id: '12', attempts: 5, maxAttempts: 5 },
        'Product write conflict exhausted retry budget',
      );
    });

    it('makes one attempt when the caller pinned a version and refuses a lost race with VERSION_MISMATCH', async () => {
      repository.update.mockResolvedValue(false);

      await expect(
        service.write(
          { productId: '12', expectedVersion: 3 },
          ProductUpdateModel.reconstitute,
          (product) => product.update({ name: 'Desk lamp' }),
        ),
      ).rejects.toMatchObject({
        code: 'VERSION_MISMATCH',
        message: 'Product 12: the If-Match version does not match the current version 4',
        details: { currentVersion: 4 },
      });
      expect(repository.update).toHaveBeenCalledTimes(1);
    });

    it('refuses a pinned version that is not the current one before changing anything', async () => {
      const mutate = jest.fn();

      await expect(
        service.write(
          { productId: '12', expectedVersion: 2 },
          ProductUpdateModel.reconstitute,
          mutate,
        ),
      ).rejects.toMatchObject({ code: 'VERSION_MISMATCH', details: { currentVersion: 3 } });
      expect(mutate).not.toHaveBeenCalled();
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('does not retry a domain refusal', async () => {
      await expect(
        service.write(
          { productId: '12', expectedVersion: undefined },
          ProductUpdateModel.reconstitute,
          (product) => product.update({ name: ' ' }),
        ),
      ).rejects.toMatchObject({ code: 'PRODUCT_NAME_INVALID' });
      expect(calls).toEqual(['load']);
    });

    it.each([
      ['after a lost race', false],
      ['after a saved change', true],
    ])(
      'passes on the refusal of the access service when the product vanished %s',
      async (_case, isUpdated) => {
        repository.update.mockImplementation(() => {
          accessService.load.mockRejectedValue(new Error('PRODUCT_NOT_FOUND'));

          return Promise.resolve(isUpdated);
        });

        await expect(
          service.write(
            { productId: '12', expectedVersion: undefined },
            ProductUpdateModel.reconstitute,
            (product) => product.update({ name: 'Desk lamp' }),
          ),
        ).rejects.toThrow('PRODUCT_NOT_FOUND');
        expect(repository.update).toHaveBeenCalledTimes(1);
      },
    );
  });
});
