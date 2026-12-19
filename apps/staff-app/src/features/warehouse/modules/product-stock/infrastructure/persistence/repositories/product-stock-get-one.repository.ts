import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  PRODUCT_STOCK_GET_ONE_REPOSITORY_PORT,
  type IProductStockGetOneProductRecord,
  type IProductStockGetOneRepositoryPort,
} from '../../../outbound';
import { ProductStockPersistenceHost } from '../host/product-stock-persistence.host';

@Injectable()
export class ProductStockGetOneRepository
  extends ProductStockPersistenceHost
  implements IProductStockGetOneRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductStockGetOneRepositoryPort> = {
    provide: PRODUCT_STOCK_GET_ONE_REPOSITORY_PORT,
    useClass: ProductStockGetOneRepository,
  };

  public async findOne(productId: string): Promise<Nullable<IProductStockGetOneProductRecord>> {
    return await this.createProductBuilder().forOne(productId).getOne();
  }

  public async sumOnHand(productId: string): Promise<number> {
    const sumRow = await this.createProductStockBuilder()
      .forSumOnHand(productId)
      .getRawOne<{ onHand: string }>();

    return Number(sumRow?.onHand ?? 0);
  }
}
