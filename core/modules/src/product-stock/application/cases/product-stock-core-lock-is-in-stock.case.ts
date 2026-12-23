import type { IProductStockCoreLockIsInStockCommand } from '@acme-core/contracts/product-stock';

import type { IProductStockCoreRepositoryPort } from '../../outbound';

export class ProductStockCoreLockIsInStockCase {
  constructor(private readonly repository: IProductStockCoreRepositoryPort) {}

  public async execute(command: IProductStockCoreLockIsInStockCommand): Promise<boolean> {
    const { productId } = command;
    const productStocks = await this.repository.lockMany([productId]);

    return productStocks.some((productStock) => productStock.isInStock);
  }
}
