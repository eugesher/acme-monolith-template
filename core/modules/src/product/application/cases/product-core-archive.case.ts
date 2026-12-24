import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IProductCoreArchiveCommand, IProductCoreView } from '@acme-core/contracts/product';

import type { ProductCoreArchiveService } from '../services/product-core-archive.service';

export class ProductCoreArchiveCase {
  constructor(
    private readonly archiveService: ProductCoreArchiveService,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IProductCoreArchiveCommand): Promise<IProductCoreView> {
    const { product, isChanged } = await this.archiveService.archive(command, (current) =>
      current.archive(),
    );

    if (!isChanged) {
      const { id, version } = product;

      this.logger.info({ id, version }, 'Product archive was a no-op');
    }

    return product;
  }
}
