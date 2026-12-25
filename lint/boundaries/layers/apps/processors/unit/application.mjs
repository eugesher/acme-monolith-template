export const appsProcessorsUnitApplication = {
  category: 'apps:processors:unit:application',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/application/**',
  capture: ['app', 'unit'],
  allow: [
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/observability',

    '@acme-<app>/processors/<unit>/domain',
    '@acme-<app>/processors/<unit>/outbound/**',

    '@acme-<app>/processors/<unit>/application',
  ],
};
