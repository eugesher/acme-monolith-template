export const appsProcessorsUnitPresentationProcessor = {
  category: 'apps:processors:unit:presentation:processor',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/presentation/*.processor.ts',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/bullmq',
    '@nestjs/common',
    'bullmq',
    'nestjs-pino',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/observability',
    '@acme-libs/toolkit',

    '@acme-core/domain',
    '@acme-core/queues',
    '@acme-core/contracts',

    '@acme-<app>/processors/<unit>/application',
    '@acme-<app>/processors/<unit>/presentation/config',
    '@acme-<app>/processors/<unit>/queues',
  ],
};
