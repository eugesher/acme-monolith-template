import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCandidate {
  readonly sku: string;
  readonly name: string;
  readonly status: ProductStatusEnum;
}
