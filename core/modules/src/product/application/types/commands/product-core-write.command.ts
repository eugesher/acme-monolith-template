import type { Maybe } from '@acme-libs/toolkit';

export interface IProductCoreWriteCommand {
  productId: string;
  expectedVersion: Maybe<number>;
}
