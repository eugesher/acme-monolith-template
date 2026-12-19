import type { ICatalogCacheReadView } from '../views/catalog-cache.view';

export interface ICatalogCacheReadCommand {
  page: number;
  limit: number;
  ttlMs: number;
  compute: () => Promise<ICatalogCacheReadView>;
}
