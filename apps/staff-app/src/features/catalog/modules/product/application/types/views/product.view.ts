import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductView {
  id: string;
  sku: string;
  name: string;
  status: ProductStatusEnum;
  version: number;
  createdAt: string;
  updatedAt: string;
}
