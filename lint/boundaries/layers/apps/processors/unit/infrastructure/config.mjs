export const appsProcessorsUnitInfrastructureConfig = {
  category: 'apps:processors:unit:infrastructure:config',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/infrastructure/config/**',
  capture: ['app', 'unit'],
  allow: [
    '@nestjs/common',
    '@acme-libs/config',
    '@acme-<app>/processors/<unit>/infrastructure/config',
  ],
};
