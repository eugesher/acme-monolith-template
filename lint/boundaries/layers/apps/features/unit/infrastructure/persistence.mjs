export const appsFeaturesUnitInfrastructurePersistence = {
  category: 'apps:features:unit:infrastructure:persistence',
  pattern: 'apps/*/src/features/{*,*/modules/*}/infrastructure/persistence/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',
    'typeorm',

    '@acme-libs/database',
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/database',
    '@acme-libs/contracts/local-storage',

    '@acme-core/domain',
    '@acme-core/entities',

    '@acme-<app>/contracts',
    '@acme-<app>/common/entities',

    '@acme-<app>/features/<unit>/domain',
    '@acme-<app>/features/<unit>/outbound/**',

    '@acme-<app>/features/<unit>/infrastructure/persistence',
  ],
};
