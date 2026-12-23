import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductPublishLedgerPayload {
  readonly subjectId: string;
  readonly version: number;
  readonly actorId: string;
  readonly occurredAt: string;
  readonly payload: {
    readonly sku: string;
    readonly previousStatus: ProductStatusEnum;
  };
}
