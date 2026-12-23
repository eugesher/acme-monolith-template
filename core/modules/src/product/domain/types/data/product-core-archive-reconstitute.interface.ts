import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreArchiveReconstitute {
  id: string;
  sku: string;
  status: ProductStatusEnum;
  version: number;
  updatedAt: Date;
}
