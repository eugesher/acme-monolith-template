import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  PRODUCT_STOCK_READ_REPOSITORY_PORT,
  type IProductStockReadRepositoryPort,
  type IProductStockView,
} from '../../../outbound';
import { ProductStockPersistenceHost } from '../host/product-stock-persistence.host';

@Injectable()
export class ProductStockReadRepository
  extends ProductStockPersistenceHost
  implements IProductStockReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductStockReadRepositoryPort> = {
    provide: PRODUCT_STOCK_READ_REPOSITORY_PORT,
    useClass: ProductStockReadRepository,
  };

  public async findOne(productId: string): Promise<Nullable<IProductStockView>> {
    const productRow = await this.createProductBuilder().forOne(productId).getOne();

    if (!productRow) {
      return null;
    }

    const sumRow = await this.createProductStockBuilder()
      .forSumOnHand(productId)
      .getRawOne<{ onHand: string }>();

    return { productId, onHand: Number(sumRow?.onHand ?? 0) };
  }
}
