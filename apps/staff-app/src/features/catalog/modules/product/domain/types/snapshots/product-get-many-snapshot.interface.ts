import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductGetManySnapshot {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly status: ProductStatusEnum;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}
