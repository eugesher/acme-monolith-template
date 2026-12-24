import type { IProductCoreLockOnSaleCommand } from '@acme-core/contracts/product';

import type { IProductCoreRepositoryPort } from '../../outbound';

export class ProductCoreLockOnSaleCase {
  constructor(private readonly repository: IProductCoreRepositoryPort) {}

  public async execute(command: IProductCoreLockOnSaleCommand): Promise<string[]> {
    const { productIds } = command;
    const products = await this.repository.lockMany([...new Set(productIds)]);

    return products.filter((product) => product.isOnSale).map((product) => product.id);
  }
}
