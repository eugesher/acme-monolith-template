import type { LedgerActorTypeEnum } from '@acme-libs/kernel';

export interface IProductStockPostSubtractQueuePayload {
  productIds: string[];
  actorType: LedgerActorTypeEnum;
  actorId: string;
  correlationId: string;
}
