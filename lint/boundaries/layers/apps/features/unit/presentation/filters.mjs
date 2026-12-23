export const appsFeaturesUnitPresentationFilters = {
  category: 'apps:features:unit:presentation:filters',
  pattern: 'apps/*/src/features/{*,*/modules/*}/presentation/filters/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/http',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-core/contracts',

    '@acme-<app>/features/<unit>/domain',

    '@acme-<app>/features/<unit>/presentation/dto',
    '@acme-<app>/features/<unit>/presentation/filters',
  ],
};
