import type { LedgerActorTypeEnum } from '@acme-libs/kernel';

export interface IProductStockPostSubtractProcessCommand {
  productIds: string[];
  actorType: LedgerActorTypeEnum;
  actorId: string;
}
