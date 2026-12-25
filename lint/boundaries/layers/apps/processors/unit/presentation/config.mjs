export const appsProcessorsUnitPresentationConfig = {
  category: 'apps:processors:unit:presentation:config',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/presentation/config/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',

    '@acme-libs/config',

    '@acme-<app>/processors/<unit>/presentation/config',
  ],
};
