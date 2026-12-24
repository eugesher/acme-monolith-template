import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IProductCorePublishCommand, IProductCoreView } from '@acme-core/contracts/product';
import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import type { ProductAggregate } from '../../domain';
import type { IProductCoreCatalogCachePort, IProductCoreLedgerPort } from '../../outbound';
import type { ProductCoreWriteService } from '../services/product-core-write.service';
import type { IProductCoreWriteView } from '../types';

export class ProductCorePublishCase {
  constructor(
    private readonly writeService: ProductCoreWriteService,
    private readonly catalogCache: IProductCoreCatalogCachePort,
    private readonly ledger: IProductCoreLedgerPort,
    private readonly productStock: IProductStockCorePort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductCorePublishCommand): Promise<IProductCoreView> {
    const { productId, expectedVersion } = command;
    const { product, isChanged } = await this.writeService.writeLocked(
      { productId, expectedVersion },
      (current) => this.publish(current),
      (writeView) => this.announce(command, writeView),
    );

    if (!isChanged) {
      this.logger.info({ id: productId }, 'Product publish was a no-op');
    }

    return product;
  }

  private async publish(product: ProductAggregate): Promise<boolean> {
    const isInStock = await this.productStock.lockIsInStock({ productId: product.id });

    return product.publish(isInStock);
  }

  private async announce(
    command: IProductCorePublishCommand,
    writeView: IProductCoreWriteView,
  ): Promise<void> {
    const { actorType, actorId } = command;
    const { previous, product } = writeView;
    const { status: previousStatus } = previous;

    await this.catalogCache.invalidate();
    await this.ledger.appendPublished({ product, previousStatus, actorType, actorId });

    this.logger.info({ id: product.id }, 'Product published');
  }
}
