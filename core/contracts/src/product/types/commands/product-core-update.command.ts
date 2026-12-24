import type { Maybe } from '@acme-libs/toolkit';

export interface IProductCoreUpdateCommand {
  productId: string;
  name: Maybe<string>;
  expectedVersion: Maybe<number>;
}
