import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { ProductAggregate } from '../../domain';
import type { IProductCoreCatalogCachePort, IProductCoreLedgerPort } from '../../outbound';
import type { IProductCoreArchiveWriteCommand, IProductCoreWriteView } from '../types';
import type { ProductCoreWriteService } from './product-core-write.service';

export class ProductCoreArchiveService {
  constructor(
    private readonly writeService: ProductCoreWriteService,
    private readonly catalogCache: IProductCoreCatalogCachePort,
    private readonly ledger: IProductCoreLedgerPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async archive(
    command: IProductCoreArchiveWriteCommand,
    mutate: (product: ProductAggregate) => boolean | Promise<boolean>,
  ): Promise<IProductCoreWriteView> {
    return await this.writeService.writeLocked(command, mutate, (writeView) =>
      this.announce(command, writeView),
    );
  }

  private async announce(
    command: IProductCoreArchiveWriteCommand,
    writeView: IProductCoreWriteView,
  ): Promise<void> {
    const { actorType, actorId } = command;
    const { previous, product } = writeView;
    const { status: previousStatus } = previous;
    const { id, version } = product;

    await this.catalogCache.invalidate();
    await this.ledger.appendArchived({ product, previousStatus, actorType, actorId });

    this.logger.info({ id, version }, 'Product archived');
  }
}
