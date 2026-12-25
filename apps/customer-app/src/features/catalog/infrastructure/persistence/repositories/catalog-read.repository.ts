import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  CATALOG_READ_REPOSITORY_PORT,
  type ICatalogListQuery,
  type ICatalogProductView,
  type ICatalogReadRepositoryPort,
} from '../../../outbound';
import { CatalogPersistenceHost } from '../host/catalog-persistence.host';

@Injectable()
export class CatalogReadRepository
  extends CatalogPersistenceHost
  implements ICatalogReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ICatalogReadRepositoryPort> = {
    provide: CATALOG_READ_REPOSITORY_PORT,
    useClass: CatalogReadRepository,
  };

  public async list(query: ICatalogListQuery): Promise<[ICatalogProductView[], number]> {
    const [productRows, total] = await this.createProductBuilder().forList(query).getManyAndCount();
    const products = productRows.map(({ id, sku, name }) => ({ id, sku, name }));

    return [products, total];
  }
}
