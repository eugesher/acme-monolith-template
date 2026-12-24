export const appsFeaturesUnitShellModule = {
  category: 'apps:features:unit:shell:module',
  pattern: 'apps/*/src/features/{*,*/modules/*}/shell/*.module.ts',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/observability',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/credentials',
    '@acme-libs/contracts/local-storage',
    '@acme-libs/contracts/observability',

    '@acme-core/modules/*',
    '@acme-core/queues',
    '@acme-core/contracts',

    '@acme-<app>/common/modules',

    '@acme-<app>/features/<unit>/application',
    '@acme-<app>/features/<unit>/infrastructure/index',
    '@acme-<app>/features/<unit>/modules/index',
    '@acme-<app>/features/<unit>/outbound/index',
    '@acme-<app>/features/<unit>/presentation/index',
    '@acme-<app>/features/<unit>/shell/*.controller',
  ],
};
