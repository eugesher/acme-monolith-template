import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IProductCandidate, ProductAggregate } from '../../domain';

export interface IProductCoreRepositoryPort {
  findOne(productId: string): Promise<Nullable<ProductAggregate>>;
  lockOne(productId: string): Promise<Nullable<ProductAggregate>>;
  lockMany(productIds: readonly string[]): Promise<ProductAggregate[]>;
  insert(candidate: IProductCandidate): Promise<Nullable<ProductAggregate>>;
  update(product: ProductAggregate): Promise<Nullable<ProductAggregate>>;
}

export const PRODUCT_CORE_REPOSITORY_PORT: PortToken<IProductCoreRepositoryPort> = Symbol(
  'PRODUCT_CORE_REPOSITORY_PORT',
);
