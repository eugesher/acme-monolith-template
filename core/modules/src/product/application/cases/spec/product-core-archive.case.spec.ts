import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCoreArchiveCommand } from '@acme-core/contracts/product';

import { ProductAggregate, type IProductSnapshot } from '../../../domain';
import { ProductCoreArchiveCase } from '../product-core-archive.case';
import type { ProductCoreArchiveService } from '../../services/product-core-archive.service';

describe('ProductCoreArchiveCase', () => {
  let command: IProductCoreArchiveCommand;
  let product: IProductSnapshot;
  let archiveService: jest.Mocked<Pick<ProductCoreArchiveService, 'archive'>>;
  let logger: PinoLoggerMock;
  let archiveCase: ProductCoreArchiveCase;

  beforeEach(() => {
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
    archiveService = { archive: jest.fn() };
    archiveService.archive.mockResolvedValue({
      previous: { ...product, status: ProductStatusEnum.ACTIVE, version: 3 },
      product,
      isChanged: true,
    });
    logger = makePinoLoggerMock();
    archiveCase = new ProductCoreArchiveCase(
      archiveService as unknown as ProductCoreArchiveService,
      logger,
    );
  });

  describe('execute', () => {
    it('answers the archived product', async () => {
      const view = await archiveCase.execute(command);

      expect(view).toBe(product);
      expect(archiveService.archive).toHaveBeenCalledWith(command, expect.any(Function));
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('hands the archive a change that takes the product off sale', async () => {
      const current = ProductAggregate.reconstitute({
        id: '12',
        sku: 'SKU-0001',
        name: 'Lamp',
        status: ProductStatusEnum.ACTIVE,
        version: 3,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      await archiveCase.execute(command);

      const [, mutate] = archiveService.archive.mock.calls[0];

      expect(mutate(current)).toBe(true);
      expect(current.toSnapshot().status).toBe('archived');
    });

    it('logs a no-op when the product was archived already', async () => {
      archiveService.archive.mockResolvedValue({ previous: product, product, isChanged: false });

      const view = await archiveCase.execute(command);

      expect(view).toBe(product);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '12', version: 4 },
        'Product archive was a no-op',
      );
    });
  });
});
