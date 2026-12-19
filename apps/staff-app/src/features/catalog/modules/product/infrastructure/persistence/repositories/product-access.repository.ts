import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  PRODUCT_ACCESS_REPOSITORY_PORT,
  type IProductAccessRecord,
  type IProductAccessRepositoryPort,
} from '../../../outbound';
import { ProductPersistenceHost } from '../host/product-persistence.host';

@Injectable()
export class ProductAccessRepository
  extends ProductPersistenceHost
  implements IProductAccessRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductAccessRepositoryPort> = {
    provide: PRODUCT_ACCESS_REPOSITORY_PORT,
    useClass: ProductAccessRepository,
  };

  public async findOne(productId: string): Promise<Nullable<IProductAccessRecord>> {
    return await this.createProductBuilder().forOne(productId).getOne();
  }
}
