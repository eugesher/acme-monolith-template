export const appsCommonModulesUnitInfrastructureCache = {
  category: 'apps:common:modules:unit:infrastructure:cache',
  pattern: 'apps/*/src/common/modules/*/infrastructure/cache/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/cache',

    '@acme-<app>/common/modules/<unit>/outbound/**',

    '@acme-<app>/common/modules/<unit>/infrastructure/cache',
  ],
};
