import type { LedgerActorTypeEnum } from '@acme-libs/kernel';

export interface IProductStockCorePostSubtractEnqueueCommand {
  productIds: string[];
  actorType: LedgerActorTypeEnum;
  actorId: string;
  correlationId: string;
  timeoutMs: number;
}
