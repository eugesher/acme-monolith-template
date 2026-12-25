export const appsFeaturesUnitPresentationDto = {
  category: 'apps:features:unit:presentation:dto',
  pattern: 'apps/*/src/features/{*,*/modules/*}/presentation/dto/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/swagger',
    'class-transformer',
    'class-validator',

    '@acme-libs/domain',
    '@acme-libs/http',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-core/domain',
    '@acme-core/queues',

    '@acme-<app>/contracts',

    '@acme-<app>/features/<unit>/domain',

    '@acme-<app>/features/<unit>/presentation/dto',
  ],
};
