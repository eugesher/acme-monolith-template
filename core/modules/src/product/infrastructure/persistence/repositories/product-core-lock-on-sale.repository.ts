import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_CORE_LOCK_ON_SALE_REPOSITORY_PORT,
  type IProductCoreLockOnSaleRecord,
  type IProductCoreLockOnSaleRepositoryPort,
} from '../../../outbound';
import { ProductCorePersistenceHost } from '../host/product-core-persistence.host';

@Injectable()
export class ProductCoreLockOnSaleRepository
  extends ProductCorePersistenceHost
  implements IProductCoreLockOnSaleRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductCoreLockOnSaleRepositoryPort> = {
    provide: PRODUCT_CORE_LOCK_ON_SALE_REPOSITORY_PORT,
    useClass: ProductCoreLockOnSaleRepository,
  };

  public async lockMany(productIds: readonly string[]): Promise<IProductCoreLockOnSaleRecord[]> {
    if (productIds.length === 0) {
      return [];
    }

    return await this.createProductBuilder().forLockMany(productIds).getMany();
  }
}
