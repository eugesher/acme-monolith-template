const ROOT = 'acme:catalog';
const VERSION = 'v2';

export const PRODUCT_CORE_CATALOG_CACHE_KEYS = {
  prefix: (): string => `${ROOT}:${VERSION}:`,
  page: (page: number, limit: number): string =>
    `${PRODUCT_CORE_CATALOG_CACHE_KEYS.prefix()}page:${page}:limit:${limit}`,
};
