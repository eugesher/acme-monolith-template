import type { Maybe } from '@acme-libs/toolkit';

export interface IProductLifecycleArchiveCommand {
  productId: string;
  expectedVersion: Maybe<number>;
  actorId: string;
}
