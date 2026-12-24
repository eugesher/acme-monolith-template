import type { IPage } from '@acme-libs/toolkit';

import type { ICatalogProductView } from '../views/catalog-product.view';

export interface ICatalogCacheReadCommand {
  page: number;
  limit: number;
  compute: () => Promise<IPage<ICatalogProductView>>;
}
