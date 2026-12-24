export const coreDomain = {
  category: 'core:domain',
  pattern: 'core/domain/src/**',
  capture: [],
  allow: [
    'class-validator',

    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-core/domain',
  ],
};
