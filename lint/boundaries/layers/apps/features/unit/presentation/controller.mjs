export const appsFeaturesUnitPresentationController = {
  category: 'apps:features:unit:presentation:controller',
  pattern: 'apps/*/src/features/{*,*/modules/*}/presentation/*.controller.ts',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',
    '@nestjs/swagger',

    '@acme-libs/auth',
    '@acme-libs/domain',
    '@acme-libs/http',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/auth',

    '@acme-core/contracts',

    '@acme-<app>/contracts',

    '@acme-<app>/features/<unit>/application',
    '@acme-<app>/features/<unit>/domain',

    '@acme-<app>/features/<unit>/presentation/dto',
    '@acme-<app>/features/<unit>/presentation/filters',
  ],
};
