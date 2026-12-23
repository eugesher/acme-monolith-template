import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCreateCandidate {
  readonly sku: string;
  readonly name: string;
  readonly status: ProductStatusEnum;
  readonly version: number;
}
