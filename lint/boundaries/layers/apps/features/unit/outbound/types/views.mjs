export const appsFeaturesUnitOutboundTypesViews = {
  category: 'apps:features:unit:outbound:types:views',
  pattern: 'apps/*/src/features/{*,*/modules/*}/outbound/types/views/**',
  capture: ['app', 'unit'],
  allow: [
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-core/domain',

    '@acme-<app>/contracts',

    '@acme-<app>/features/<unit>/outbound/**',
  ],
};
