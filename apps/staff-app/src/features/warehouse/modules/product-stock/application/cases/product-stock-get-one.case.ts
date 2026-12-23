import { ProductStockCoreProductNotFoundException } from '@acme-core/contracts/product-stock';

import type { IProductStockReadRepositoryPort, IProductStockView } from '../../outbound';
import type { IProductStockGetOneCommand } from '../types';

export class ProductStockGetOneCase {
  constructor(private readonly readRepository: IProductStockReadRepositoryPort) {}

  public async execute(command: IProductStockGetOneCommand): Promise<IProductStockView> {
    const { productId } = command;
    const productStock = await this.readRepository.findOne(productId);

    if (!productStock) {
      throw new ProductStockCoreProductNotFoundException(productId);
    }

    return productStock;
  }
}
