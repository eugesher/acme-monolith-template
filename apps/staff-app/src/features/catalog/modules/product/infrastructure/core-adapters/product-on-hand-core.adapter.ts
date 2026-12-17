import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_STOCK_CORE_PORT,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  PRODUCT_ON_HAND_PORT,
  type IProductOnHandLockCommand,
  type IProductOnHandPort,
  type IProductOnHandView,
} from '../../outbound';

@Injectable()
export class ProductOnHandCoreAdapter implements IProductOnHandPort {
  public static readonly PROVIDER: ClassProvider<IProductOnHandPort> = {
    provide: PRODUCT_ON_HAND_PORT,
    useClass: ProductOnHandCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lock(command: IProductOnHandLockCommand): Promise<IProductOnHandView[]> {
    const { productIds } = command;

    return await this.productStock.lock({ productIds });
  }
}
