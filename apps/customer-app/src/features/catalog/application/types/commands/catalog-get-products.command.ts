import type { Maybe } from '@acme-libs/toolkit';

export interface ICatalogGetProductsCommand {
  page: Maybe<number>;
  limit: Maybe<number>;
}
