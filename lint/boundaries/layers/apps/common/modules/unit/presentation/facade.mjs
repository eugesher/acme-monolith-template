export const appsCommonModulesUnitPresentationFacade = {
  category: 'apps:common:modules:unit:presentation:facade',
  pattern: 'apps/*/src/common/modules/*/presentation/*.facade.ts',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-<app>/contracts/<unit>',

    '@acme-<app>/common/modules/<unit>/application',
  ],
};
