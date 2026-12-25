export const appsProcessorsUnitPresentationProcessorSpec = {
  category: 'apps:processors:unit:presentation:processor-spec',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/presentation/spec/*.processor.spec.ts',
  capture: ['app', 'unit'],
  allow: [
    'bullmq',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/observability',
    '@acme-libs/testing',
    '@acme-libs/toolkit',

    '@acme-core/domain',
    '@acme-core/contracts',

    '@acme-<app>/processors/<unit>/application',
    '@acme-<app>/processors/<unit>/presentation/*.processor',
    '@acme-<app>/processors/<unit>/queues',
  ],
};
