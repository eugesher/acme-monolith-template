import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductGetManyReconstitute {
  id: string;
  sku: string;
  name: string;
  status: ProductStatusEnum;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
