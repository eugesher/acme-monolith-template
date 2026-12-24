import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type { Product } from '@acme-core/entities';

import {
  PRODUCT_READ_REPOSITORY_PORT,
  type IProductListQuery,
  type IProductReadRepositoryPort,
  type IProductView,
} from '../../../outbound';
import { ProductPersistenceHost } from '../host/product-persistence.host';

@Injectable()
export class ProductReadRepository
  extends ProductPersistenceHost
  implements IProductReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductReadRepositoryPort> = {
    provide: PRODUCT_READ_REPOSITORY_PORT,
    useClass: ProductReadRepository,
  };

  public async list(query: IProductListQuery): Promise<[IProductView[], number]> {
    const [productRows, total] = await this.createProductBuilder().forList(query).getManyAndCount();

    return [productRows.map((productRow) => ProductReadRepository.toView(productRow)), total];
  }

  public async findOne(productId: string): Promise<Nullable<IProductView>> {
    const productRow = await this.createProductBuilder().forOne(productId).getOne();

    return productRow && ProductReadRepository.toView(productRow);
  }

  public async lockOne(productId: string): Promise<boolean> {
    const productRow = await this.createProductBuilder().forLockOne(productId).getOne();

    return productRow !== null;
  }

  private static toView(productRow: Product): IProductView {
    const { id, sku, name, status, version, createdAt, updatedAt } = productRow;

    return {
      id,
      sku,
      name,
      status,
      version,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
  }
}
