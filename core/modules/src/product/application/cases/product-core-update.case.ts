import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IProductCoreUpdateCommand, IProductCoreView } from '@acme-core/contracts/product';

import type { IProductCoreCatalogCachePort } from '../../outbound';
import type { ProductCoreWriteService } from '../services/product-core-write.service';
import type { IProductCoreWriteView } from '../types';

export class ProductCoreUpdateCase {
  constructor(
    private readonly writeService: ProductCoreWriteService,
    private readonly catalogCache: IProductCoreCatalogCachePort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductCoreUpdateCommand): Promise<IProductCoreView> {
    const { productId, name, expectedVersion } = command;
    const { product, isChanged } = await this.writeService.write(
      { productId, expectedVersion },
      (current) => current.update({ name }),
      (writeView) => this.announce(writeView),
    );

    if (!isChanged) {
      const { id, version } = product;

      this.logger.info({ id, version }, 'Product update was a no-op');
    }

    return product;
  }

  private async announce(writeView: IProductCoreWriteView): Promise<void> {
    const { id, version } = writeView.product;

    await this.catalogCache.invalidate();

    this.logger.info({ id, version }, 'Product updated');
  }
}
