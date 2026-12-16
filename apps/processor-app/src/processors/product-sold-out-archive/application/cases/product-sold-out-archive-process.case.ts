import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_ON_HAND_PORT,
  PRODUCT_SOLD_OUT_ARCHIVE_PROCESS_REPOSITORY_PORT,
  PRODUCT_SOLD_OUT_ARCHIVE_PRODUCT_PORT,
  PRODUCT_SOLD_OUT_ARCHIVE_TRANSACTION_PORT,
  type IProductSoldOutArchiveOnHandPort,
  type IProductSoldOutArchiveProcessRepositoryPort,
  type IProductSoldOutArchiveProductPort,
  type IProductSoldOutArchiveTransactionPort,
} from '../../outbound';

@Injectable()
export class ProductSoldOutArchiveProcessCase {
  constructor(
    @Inject(PRODUCT_SOLD_OUT_ARCHIVE_PROCESS_REPOSITORY_PORT)
    private readonly repository: IProductSoldOutArchiveProcessRepositoryPort,
    @Inject(PRODUCT_SOLD_OUT_ARCHIVE_ON_HAND_PORT)
    private readonly onHand: IProductSoldOutArchiveOnHandPort,
    @Inject(PRODUCT_SOLD_OUT_ARCHIVE_PRODUCT_PORT)
    private readonly product: IProductSoldOutArchiveProductPort,
    @Inject(PRODUCT_SOLD_OUT_ARCHIVE_TRANSACTION_PORT)
    private readonly transaction: IProductSoldOutArchiveTransactionPort,
    @InjectPinoLogger(ProductSoldOutArchiveProcessCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(): Promise<void> {
    try {
      await this.archiveSoldOut();
    } catch (error) {
      this.logger.warn({ err: error }, 'Sold-out archive failed, the next tick retries');
    }
  }

  private async archiveSoldOut(): Promise<void> {
    const soldOutProducts = await this.repository.findActiveSoldOutMany();
    const archivedProductIds: string[] = [];

    for (const { id: productId } of soldOutProducts) {
      const archived = await this.transaction.run(() => this.archiveOne(productId));

      if (archived) {
        archivedProductIds.push(productId);
      }
    }

    this.logger.info({ productIds: archivedProductIds }, 'Sold-out products archived');
  }

  private async archiveOne(productId: string): Promise<boolean> {
    const stockOnHand = await this.onHand.lock({ productIds: [productId] });
    const isInStock = stockOnHand.some((row) => row.quantity > 0);

    if (isInStock) {
      return false;
    }

    const archiveResult = await this.product.archive({ productId });

    return archiveResult.archived;
  }
}
