export const appsProcessorsUnitInfrastructurePersistence = {
  category: 'apps:processors:unit:infrastructure:persistence',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/infrastructure/persistence/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',
    'typeorm',

    '@acme-libs/database',
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/observability',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/database',

    '@acme-core/entities',

    '@acme-<app>/processors/<unit>/domain',
    '@acme-<app>/processors/<unit>/outbound/**',

    '@acme-<app>/processors/<unit>/infrastructure/persistence',
  ],
};
