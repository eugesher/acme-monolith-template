import type { LedgerActorTypeEnum } from '@acme-libs/kernel';

export interface IProductStockPostSubtractLifecycleArchiveCommand {
  productId: string;
  actorType: LedgerActorTypeEnum;
  actorId: string;
}
