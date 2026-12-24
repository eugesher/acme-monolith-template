import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import type { IProductUpdateCommand } from '../types';

export class ProductUpdateCase {
  constructor(private readonly product: IProductCorePort) {}

  public async execute(command: IProductUpdateCommand): Promise<IProductCoreView> {
    const { productId, name, expectedVersion } = command;

    return await this.product.update({ productId, name, expectedVersion });
  }
}
