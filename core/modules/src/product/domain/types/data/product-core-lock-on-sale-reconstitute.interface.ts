import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreLockOnSaleReconstitute {
  id: string;
  status: ProductStatusEnum;
}
