import { Inject, Injectable } from '@nestjs/common';

import { ProductStockGetOneModel, ProductStockProductNotFoundException } from '../../domain';
import {
  PRODUCT_STOCK_GET_ONE_REPOSITORY_PORT,
  type IProductStockGetOneRepositoryPort,
} from '../../outbound';
import type { IProductStockGetOneCommand, IProductStockView } from '../types';

@Injectable()
export class ProductStockGetOneCase {
  constructor(
    @Inject(PRODUCT_STOCK_GET_ONE_REPOSITORY_PORT)
    private readonly repository: IProductStockGetOneRepositoryPort,
  ) {}

  public async execute(command: IProductStockGetOneCommand): Promise<IProductStockView> {
    const { productId } = command;
    const productRecord = await this.repository.findOne(productId);

    if (!productRecord) {
      throw new ProductStockProductNotFoundException(productId);
    }

    const onHand = await this.repository.sumOnHand(productId);
    const productStock = ProductStockGetOneModel.reconstitute({ productId, onHand });

    return productStock.toSnapshot();
  }
}
