export const coreModulesUnitApplication = {
  category: 'core:modules:unit:application',
  pattern: 'core/modules/src/*/application/**',
  capture: ['unit'],
  allow: [
    '@nestjs/common',
    'nestjs-pino',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/local-storage',
    '@acme-libs/contracts/observability',

    '@acme-core/domain',
    '@acme-core/contracts/<unit>',

    '@acme-core/modules/<unit>/domain',
    '@acme-core/modules/<unit>/outbound/**',

    '@acme-core/modules/<unit>/application',
  ],
};
