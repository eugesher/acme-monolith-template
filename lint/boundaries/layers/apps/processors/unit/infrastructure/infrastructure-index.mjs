export const appsProcessorsUnitInfrastructureIndex = {
  category: 'apps:processors:unit:infrastructure:index',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/infrastructure/index.ts',
  capture: ['app', 'unit'],
  allow: [
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-<app>/processors/<unit>/infrastructure/persistence',
  ],
};
