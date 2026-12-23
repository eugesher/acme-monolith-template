import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductUpdatePayload {
  readonly id: string;
  readonly versionAsRead: number;
  readonly name: string;
  readonly status: ProductStatusEnum;
  readonly version: number;
}
