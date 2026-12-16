import type { LedgerActorTypeEnum } from '@acme-libs/kernel';
import type { Maybe, Nullable } from '@acme-libs/toolkit';

export interface IProductCoreArchiveCommand {
  productId: string;
  expectedVersion: Maybe<number>;
  actorType: LedgerActorTypeEnum;
  actorId: Nullable<string>;
}
