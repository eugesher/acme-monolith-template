export const appsCommonModulesUnitOutboundTypesViews = {
  category: 'apps:common:modules:unit:outbound:types:views',
  pattern: 'apps/*/src/common/modules/*/outbound/types/views/**',
  capture: ['app', 'unit'],
  allow: [
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-<app>/contracts/<unit>',

    '@acme-<app>/common/modules/<unit>/outbound/**',
  ],
};
