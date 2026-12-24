import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_CORE_READ_REPOSITORY_PORT,
  type IProductCoreFindSoldOutIdsQuery,
  type IProductCoreReadRepositoryPort,
} from '../../../outbound';
import { ProductCorePersistenceHost } from '../host/product-core-persistence.host';

@Injectable()
export class ProductCoreReadRepository
  extends ProductCorePersistenceHost
  implements IProductCoreReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductCoreReadRepositoryPort> = {
    provide: PRODUCT_CORE_READ_REPOSITORY_PORT,
    useClass: ProductCoreReadRepository,
  };

  public async findSoldOutIds(query: IProductCoreFindSoldOutIdsQuery): Promise<string[]> {
    if (query.productIds?.length === 0) {
      return [];
    }

    const productRows = await this.createProductBuilder().forSoldOut(query).getMany();

    return productRows.map(({ id }) => id);
  }
}
