import type { LedgerActorTypeEnum } from '@acme-libs/kernel';

export interface IProductStockPostSubtractArchiveCommand {
  productId: string;
  actorType: LedgerActorTypeEnum;
  actorId: string;
}
