export const coreModulesUnitPresentationFacade = {
  category: 'core:modules:unit:presentation:facade',
  pattern: 'core/modules/src/*/presentation/*.facade.ts',
  capture: ['unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-core/contracts/<unit>',

    '@acme-core/modules/<unit>/application',
  ],
};
