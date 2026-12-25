import type { FactoryProvider } from '@nestjs/common';

import { ConfigValueProvider } from '@acme-libs/config';

import { CATALOG_CACHE_TTL_MS_DEFAULT_TOKEN } from './tokens/catalog-cache-ttl-ms-default.token';

export const CatalogConfigCacheTtlMsDefaultProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: CATALOG_CACHE_TTL_MS_DEFAULT_TOKEN,
    configProperty: 'CACHE_TTL_MS_DEFAULT',
  });
