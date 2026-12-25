import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IProductCoreArchiveSoldOutCommand } from '@acme-core/contracts/product';
import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import type { ProductAggregate } from '../../domain';
import type { IProductCoreReadRepositoryPort } from '../../outbound';
import type { ProductCoreArchiveService } from '../services/product-core-archive.service';

export class ProductCoreArchiveSoldOutCase {
  constructor(
    private readonly archiveService: ProductCoreArchiveService,
    private readonly readRepository: IProductCoreReadRepositoryPort,
    private readonly productStock: IProductStockCorePort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductCoreArchiveSoldOutCommand): Promise<void> {
    const { productIds } = command;
    const soldOutProductIds = await this.readRepository.findSoldOutIds({ productIds });
    const archivedProductIds: string[] = [];
    const failures: unknown[] = [];

    for (const productId of soldOutProductIds) {
      try {
        const isArchived = await this.archiveOne(command, productId);

        if (isArchived) {
          archivedProductIds.push(productId);
        }
      } catch (error) {
        this.logger.warn(
          { err: error, id: productId },
          'Sold-out product archive failed, the others go on',
        );
        failures.push(error);
      }
    }

    if (archivedProductIds.length > 0) {
      this.logger.info({ productIds: archivedProductIds }, 'Sold-out products archived');
    }

    if (failures.length > 0) {
      throw failures[0];
    }
  }

  private async archiveOne(
    command: IProductCoreArchiveSoldOutCommand,
    productId: string,
  ): Promise<boolean> {
    const { actorType, actorId } = command;
    const { isChanged } = await this.archiveService.archive(
      { productId, expectedVersion: undefined, actorType, actorId },
      (product) => this.archiveSoldOut(product),
    );

    return isChanged;
  }

  private async archiveSoldOut(product: ProductAggregate): Promise<boolean> {
    const isInStock = await this.productStock.lockIsInStock({ productId: product.id });

    return product.archiveSoldOut(isInStock);
  }
}
