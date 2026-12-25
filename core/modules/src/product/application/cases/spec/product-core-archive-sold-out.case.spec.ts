import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCoreArchiveSoldOutCommand } from '@acme-core/contracts/product';
import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import { ProductAggregate } from '../../../domain';
import { ProductCoreArchiveSoldOutCase } from '../product-core-archive-sold-out.case';
import type { IProductCoreReadRepositoryPort } from '../../../outbound';
import type { ProductCoreArchiveService } from '../../services/product-core-archive.service';
import type { IProductCoreWriteView } from '../../types';

describe('ProductCoreArchiveSoldOutCase', () => {
  let command: IProductCoreArchiveSoldOutCommand;
  let writeView: IProductCoreWriteView;
  let archiveService: jest.Mocked<Pick<ProductCoreArchiveService, 'archive'>>;
  let readRepository: jest.Mocked<IProductCoreReadRepositoryPort>;
  let productStock: jest.Mocked<IProductStockCorePort>;
  let logger: PinoLoggerMock;
  let archiveSoldOutCase: ProductCoreArchiveSoldOutCase;

  beforeEach(() => {
    command = {
      productIds: ['12', '13', '14'],
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: '101',
    };
    writeView = {
      previous: {
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.ACTIVE,
        version: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      product: {
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.ARCHIVED,
        version: 4,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-03T00:00:00.000Z',
      },
      isChanged: true,
    };
    archiveService = { archive: jest.fn() };
    archiveService.archive.mockResolvedValue(writeView);
    readRepository = { findSoldOutIds: jest.fn() };
    readRepository.findSoldOutIds.mockResolvedValue(['12', '13']);
    productStock = { add: jest.fn(), lockIsInStock: jest.fn(), subtract: jest.fn() };
    logger = makePinoLoggerMock();
    archiveSoldOutCase = new ProductCoreArchiveSoldOutCase(
      archiveService as unknown as ProductCoreArchiveService,
      readRepository,
      productStock,
      logger,
    );
  });

  describe('execute', () => {
    it('archives every product that looks sold out, one by one, and logs their ids', async () => {
      await archiveSoldOutCase.execute(command);

      expect(readRepository.findSoldOutIds).toHaveBeenCalledWith({
        productIds: ['12', '13', '14'],
      });
      expect(archiveService.archive.mock.calls.map(([archiveCommand]) => archiveCommand)).toEqual([
        { productId: '12', expectedVersion: undefined, actorType: 'customer', actorId: '101' },
        { productId: '13', expectedVersion: undefined, actorType: 'customer', actorId: '101' },
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        { productIds: ['12', '13'] },
        'Sold-out products archived',
      );
    });

    it('looks at every product when the command names none', async () => {
      await archiveSoldOutCase.execute({
        productIds: undefined,
        actorType: ActorTypeEnum.SYSTEM,
        actorId: null,
      });

      expect(readRepository.findSoldOutIds).toHaveBeenCalledWith({ productIds: undefined });
    });

    it.each([
      [false, true, 'archived'],
      [true, false, 'active'],
    ])(
      'hands the archive a change that asks for the stock under its lock: isInStock %s answers %s',
      async (isInStock, isChanged, status) => {
        const current = ProductAggregate.reconstitute({
          id: '12',
          sku: 'SKU-0001',
          name: 'Lamp',
          status: ProductStatusEnum.ACTIVE,
          version: 3,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        });

        productStock.lockIsInStock.mockResolvedValue(isInStock);

        await archiveSoldOutCase.execute(command);

        const [, mutate] = archiveService.archive.mock.calls[0];

        await expect(mutate(current)).resolves.toBe(isChanged);
        expect(productStock.lockIsInStock).toHaveBeenCalledWith({ productId: '12' });
        expect(current.toSnapshot().status).toBe(status);
      },
    );

    it('names in the log only the products it archived', async () => {
      archiveService.archive.mockResolvedValueOnce({ ...writeView, isChanged: false });

      await archiveSoldOutCase.execute(command);

      expect(logger.info).toHaveBeenCalledWith(
        { productIds: ['13'] },
        'Sold-out products archived',
      );
    });

    it('logs nothing when it archived nothing', async () => {
      readRepository.findSoldOutIds.mockResolvedValue([]);

      await archiveSoldOutCase.execute(command);

      expect(archiveService.archive).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('goes on past a product that fails, names it in a warning and fails in the end', async () => {
      const error = new Error('deadlock');

      archiveService.archive.mockRejectedValueOnce(error);

      const execution = archiveSoldOutCase.execute(command);

      await expect(execution).rejects.toBe(error);
      expect(archiveService.archive.mock.calls.map(([{ productId }]) => productId)).toEqual([
        '12',
        '13',
      ]);
      expect(logger.warn.mock.calls).toEqual([
        [{ err: error, id: '12' }, 'Sold-out product archive failed, the others go on'],
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        { productIds: ['13'] },
        'Sold-out products archived',
      );
    });

    it('fails with the first failure when every product fails and logs none as archived', async () => {
      const error = new Error('deadlock');

      archiveService.archive
        .mockRejectedValueOnce(error)
        .mockRejectedValueOnce(new Error('lock wait timeout'));

      const execution = archiveSoldOutCase.execute(command);

      await expect(execution).rejects.toBe(error);
      expect(logger.warn).toHaveBeenCalledTimes(2);
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
