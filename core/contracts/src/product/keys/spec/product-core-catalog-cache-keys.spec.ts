import { PRODUCT_CORE_CATALOG_CACHE_KEYS } from '../product-core-catalog-cache-keys';

describe('PRODUCT_CORE_CATALOG_CACHE_KEYS', () => {
  it('names one page of the catalog by its number and its limit', () => {
    const key = PRODUCT_CORE_CATALOG_CACHE_KEYS.page(2, 20);

    expect(key).toBe('acme:catalog:v2:page:2:limit:20');
  });

  it('starts every page with the prefix that the invalidation deletes', () => {
    const prefix = PRODUCT_CORE_CATALOG_CACHE_KEYS.prefix();
    const key = PRODUCT_CORE_CATALOG_CACHE_KEYS.page(1, 100);

    expect(prefix).toBe('acme:catalog:v2:');
    expect(key.startsWith(prefix)).toBe(true);
  });
});
