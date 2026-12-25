export const appsProcessorsUnitPresentationIndex = {
  category: 'apps:processors:unit:presentation:index',
  pattern: 'apps/*/src/processors/{*,*/modules/*}/presentation/index.ts',
  capture: ['app', 'unit'],
  allow: [
    '@acme-<app>/processors/<unit>/presentation/*.processor',
    '@acme-<app>/processors/<unit>/presentation/config',
  ],
};
