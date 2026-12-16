import type { LedgerActorTypeEnum } from '@acme-libs/kernel';

export interface IProductStockPostSubtractPayload {
  productIds: string[];
  actorType: LedgerActorTypeEnum;
  actorId: string;
  correlationId: string;
}
