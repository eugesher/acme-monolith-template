import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { ProductOutOfStockException, ProductPublishModel } from '../../domain';
import {
  PRODUCT_CATALOG_CACHE_PORT,
  PRODUCT_INVENTORY_PORT,
  PRODUCT_LEDGER_PORT,
  type IProductCatalogCachePort,
  type IProductInventoryPort,
  type IProductLedgerPort,
} from '../../outbound';
import { ProductWriteService } from '../services/product-write.service';
import type { IProductPublishCommand, IProductView } from '../types';

@Injectable()
export class ProductPublishCase {
  constructor(
    private readonly writeService: ProductWriteService,
    @Inject(PRODUCT_CATALOG_CACHE_PORT)
    private readonly catalogCache: IProductCatalogCachePort,
    @Inject(PRODUCT_INVENTORY_PORT)
    private readonly inventory: IProductInventoryPort,
    @Inject(PRODUCT_LEDGER_PORT)
    private readonly ledger: IProductLedgerPort,
    @InjectPinoLogger(ProductPublishCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IProductPublishCommand): Promise<IProductView> {
    const { productId, expectedVersion, actorId } = command;
    const writeResult = await this.writeService.write(
      { productId, expectedVersion },
      ProductPublishModel.reconstitute,
      (product) => product.publish(),
      () => this.assertInStock(productId),
    );
    const { product, answer: previousStatus } = writeResult;
    const productLoggerPayload = product.toLoggerPayload();

    if (previousStatus === undefined) {
      this.logger.info(productLoggerPayload, 'Product publish was a no-op');

      return product.toSnapshot();
    }

    const productLedgerPayload = product.toLedgerPayload(previousStatus, actorId);

    await this.catalogCache.invalidate();
    await this.ledger.appendPublished(productLedgerPayload);

    this.logger.info(productLoggerPayload, 'Product published');

    return product.toSnapshot();
  }

  private async assertInStock(productId: string): Promise<void> {
    const stockOnHand = await this.inventory.lock({ productIds: [productId] });
    const isInStock = stockOnHand.some((row) => row.quantity > 0);

    if (!isInStock) {
      throw new ProductOutOfStockException(productId);
    }
  }
}
