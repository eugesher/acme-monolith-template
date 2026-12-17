export const appsGlobalUnitInfrastructureCache = {
  category: 'apps:global:unit:infrastructure:cache',
  pattern: 'apps/*/src/global/*/infrastructure/cache/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/cache',

    '@acme-<app>/global/<unit>/outbound/**',

    '@acme-<app>/global/<unit>/infrastructure/cache',
  ],
};
