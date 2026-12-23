import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductLedgerAppendCreatedCommand {
  subjectId: string;
  actorId: string;
  occurredAt: string;
  payload: {
    sku: string;
    name: string;
  };
}

export interface IProductLedgerAppendPublishedCommand {
  subjectId: string;
  version: number;
  actorId: string;
  occurredAt: string;
  payload: {
    sku: string;
    previousStatus: ProductStatusEnum;
  };
}
