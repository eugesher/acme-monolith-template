import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreArchiveUpdatePayload {
  readonly id: string;
  readonly versionAsRead: number;
  readonly status: ProductStatusEnum;
  readonly version: number;
}
