import {
  ProductStockCoreProductNotFoundException,
  type IProductStockCoreSubtractCommand,
} from '@acme-core/contracts/product-stock';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import type {
  IProductStockCorePostSubtractAnnounceCommand,
  IProductStockCorePostSubtractPort,
  IProductStockCoreRepositoryPort,
} from '../../outbound';

export class ProductStockCoreSubtractCase {
  constructor(
    private readonly repository: IProductStockCoreRepositoryPort,
    private readonly postSubtract: IProductStockCorePostSubtractPort,
    private readonly transaction: ITransactionPort,
  ) {}

  public async execute(command: IProductStockCoreSubtractCommand): Promise<void> {
    await this.transaction.run(() => this.subtract(command));
  }

  private async subtract(command: IProductStockCoreSubtractCommand): Promise<void> {
    const { lines, actorType, actorId } = command;
    const productIds = [...new Set(lines.map((line) => line.productId))];
    const productStocks = await this.repository.lockMany(productIds);

    for (const productId of productIds) {
      const productStock = productStocks.find((candidate) => candidate.id === productId);

      if (!productStock) {
        throw new ProductStockCoreProductNotFoundException(productId);
      }

      productStock.subtract(lines.filter((line) => line.productId === productId));
    }

    await this.repository.append(productStocks);

    this.transaction.afterCommit(() => this.announce({ productIds, actorType, actorId }));
  }

  private async announce(command: IProductStockCorePostSubtractAnnounceCommand): Promise<void> {
    await this.postSubtract.announce(command);
  }
}
