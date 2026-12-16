import type { LedgerActorTypeEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

export interface IProductCoreArchiveCommand {
  productId: string;
  expectedVersion: Maybe<number>;
  actorType: LedgerActorTypeEnum;
  actorId: string;
}
