export const appsGlobalUnitPresentationFacade = {
  category: 'apps:global:unit:presentation:facade',
  pattern: 'apps/*/src/global/*/presentation/*.facade.ts',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',
    '@acme-libs/contracts/auth',

    '@acme-<app>/global/<unit>/application',
  ],
};
