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
    const { productIds, actorType, actorId } = command;
    const soldOutProductIds = await this.readRepository.findSoldOutIds({ productIds });
    const archivedProductIds: string[] = [];

    for (const productId of soldOutProductIds) {
      const { isChanged } = await this.archiveService.archive(
        { productId, expectedVersion: undefined, actorType, actorId },
        (product) => this.archiveSoldOut(product),
      );

      if (isChanged) {
        archivedProductIds.push(productId);
      }
    }

    if (archivedProductIds.length > 0) {
      this.logger.info({ productIds: archivedProductIds }, 'Sold-out products archived');
    }
  }

  private async archiveSoldOut(product: ProductAggregate): Promise<boolean> {
    const isInStock = await this.productStock.lockIsInStock({ productId: product.id });

    return product.archiveSoldOut(isInStock);
  }
}
