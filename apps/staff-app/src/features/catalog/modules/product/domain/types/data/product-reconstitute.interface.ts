import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductReconstitute {
  id: string;
  sku: string;
  name: string;
  status: ProductStatusEnum;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
