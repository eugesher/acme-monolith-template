import { Injectable, type ClassProvider } from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';
import type { Nullable } from '@acme-libs/toolkit';

import { ProductAggregate, type IProductCandidate } from '../../../domain';
import { PRODUCT_CORE_REPOSITORY_PORT, type IProductCoreRepositoryPort } from '../../../outbound';
import { ProductCorePersistenceHost } from '../host/product-core-persistence.host';

@Injectable()
export class ProductCoreRepository
  extends ProductCorePersistenceHost
  implements IProductCoreRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IProductCoreRepositoryPort> = {
    provide: PRODUCT_CORE_REPOSITORY_PORT,
    useClass: ProductCoreRepository,
  };

  public async findOne(productId: string): Promise<Nullable<ProductAggregate>> {
    const productRow = await this.createProductBuilder().forOne(productId).getOne();

    return productRow && ProductAggregate.reconstitute(productRow);
  }

  public async lockOne(productId: string): Promise<Nullable<ProductAggregate>> {
    const productRow = await this.createProductBuilder().forLockOne(productId).getOne();

    return productRow && ProductAggregate.reconstitute(productRow);
  }

  public async lockMany(productIds: readonly string[]): Promise<ProductAggregate[]> {
    if (productIds.length === 0) {
      return [];
    }

    const productRows = await this.createProductBuilder().forLockMany(productIds).getMany();

    return productRows.map((productRow) => ProductAggregate.reconstitute(productRow));
  }

  public async insert(candidate: IProductCandidate): Promise<Nullable<ProductAggregate>> {
    const { sku, name, status } = candidate;
    const productId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.productRepository.insertOne({ sku, name, status }),
    );

    return productId === null ? null : await this.findOne(productId);
  }

  public async update(product: ProductAggregate): Promise<Nullable<ProductAggregate>> {
    const { id, name, status, version } = product.toSnapshot();
    const updateResult = await this.productRepository.update({ id, version }, { name, status });

    return updateResult.affected === 1 ? await this.findOne(id) : null;
  }
}
