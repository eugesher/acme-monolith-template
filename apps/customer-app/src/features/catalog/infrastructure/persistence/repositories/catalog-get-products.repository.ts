import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  CATALOG_GET_PRODUCTS_REPOSITORY_PORT,
  type ICatalogGetProductsQuery,
  type ICatalogGetProductsRecord,
  type ICatalogGetProductsRepositoryPort,
} from '../../../outbound';
import { CatalogPersistenceHost } from '../host/catalog-persistence.host';

@Injectable()
export class CatalogGetProductsRepository
  extends CatalogPersistenceHost
  implements ICatalogGetProductsRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ICatalogGetProductsRepositoryPort> = {
    provide: CATALOG_GET_PRODUCTS_REPOSITORY_PORT,
    useClass: CatalogGetProductsRepository,
  };

  public async list(query: ICatalogGetProductsQuery): Promise<ICatalogGetProductsRecord> {
    return await this.createProductBuilder().forList(query).getManyAndCount();
  }
}
