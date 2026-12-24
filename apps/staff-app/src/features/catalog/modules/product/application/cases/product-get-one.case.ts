import { ProductCoreNotFoundException } from '@acme-core/contracts/product';

import type { IProductReadRepositoryPort, IProductView } from '../../outbound';
import type { IProductGetOneCommand } from '../types';

export class ProductGetOneCase {
  constructor(private readonly readRepository: IProductReadRepositoryPort) {}

  public async execute(command: IProductGetOneCommand): Promise<IProductView> {
    const { productId } = command;
    const product = await this.readRepository.findOne(productId);

    if (!product) {
      throw new ProductCoreNotFoundException(productId);
    }

    return product;
  }
}
