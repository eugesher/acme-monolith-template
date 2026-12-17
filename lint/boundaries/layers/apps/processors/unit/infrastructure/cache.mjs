export const appsProcessorsUnitInfrastructureCache = {
  category: 'apps:processors:unit:infrastructure:cache',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/infrastructure/cache/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/cache',

    '@acme-<app>/processors/<unit>/outbound/**',

    '@acme-<app>/processors/<unit>/infrastructure/cache',
  ],
};
