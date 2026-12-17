import type { ProductStatusEnum } from '@acme-libs/kernel';

export interface IProductCreateCandidate {
  readonly sku: string;
  readonly name: string;
  readonly status: ProductStatusEnum;
  readonly version: number;
}
