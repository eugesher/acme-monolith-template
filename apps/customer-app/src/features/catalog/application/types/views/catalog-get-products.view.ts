import type { IPage } from '@acme-libs/toolkit';

export type ICatalogGetProductsView = IPage<{
  id: string;
  sku: string;
  name: string;
}>;
