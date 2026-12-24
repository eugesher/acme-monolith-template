import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreView {
  id: string;
  sku: string;
  name: string;
  status: ProductStatusEnum;
  version: number;
  createdAt: string;
  updatedAt: string;
}
