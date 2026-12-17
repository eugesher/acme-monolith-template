import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT,
  PRODUCT_STOCK_POST_SUBTRACT_LIFECYCLE_PORT,
  PRODUCT_STOCK_POST_SUBTRACT_PROCESS_REPOSITORY_PORT,
  PRODUCT_STOCK_POST_SUBTRACT_TRANSACTION_PORT,
  type IProductStockPostSubtractInventoryPort,
  type IProductStockPostSubtractLifecycleArchiveCommand,
  type IProductStockPostSubtractLifecyclePort,
  type IProductStockPostSubtractProcessRepositoryPort,
  type IProductStockPostSubtractTransactionPort,
} from '../../outbound';
import type { IProductStockPostSubtractProcessCommand } from '../types';

@Injectable()
export class ProductStockPostSubtractProcessCase {
  constructor(
    @Inject(PRODUCT_STOCK_POST_SUBTRACT_PROCESS_REPOSITORY_PORT)
    private readonly repository: IProductStockPostSubtractProcessRepositoryPort,
    @Inject(PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT)
    private readonly inventory: IProductStockPostSubtractInventoryPort,
    @Inject(PRODUCT_STOCK_POST_SUBTRACT_LIFECYCLE_PORT)
    private readonly lifecycle: IProductStockPostSubtractLifecyclePort,
    @Inject(PRODUCT_STOCK_POST_SUBTRACT_TRANSACTION_PORT)
    private readonly transaction: IProductStockPostSubtractTransactionPort,
    @InjectPinoLogger(ProductStockPostSubtractProcessCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IProductStockPostSubtractProcessCommand): Promise<void> {
    const { productIds, actorType, actorId } = command;
    const activeProducts = await this.repository.findActiveMany(productIds);
    const archivedProductIds: string[] = [];

    for (const { id: productId } of activeProducts) {
      const archived = await this.transaction.run(() =>
        this.archiveOne({ productId, actorType, actorId }),
      );

      if (archived) {
        archivedProductIds.push(productId);
      }
    }

    if (archivedProductIds.length > 0) {
      this.logger.info({ productIds: archivedProductIds }, 'Sold-out products archived');
    }
  }

  private async archiveOne(
    command: IProductStockPostSubtractLifecycleArchiveCommand,
  ): Promise<boolean> {
    const { productId, actorType, actorId } = command;
    const stockOnHand = await this.inventory.lock({ productIds: [productId] });
    const isInStock = stockOnHand.some((row) => row.quantity > 0);

    if (isInStock) {
      return false;
    }

    const archiveResult = await this.lifecycle.archive({ productId, actorType, actorId });

    return archiveResult.archived;
  }
}
