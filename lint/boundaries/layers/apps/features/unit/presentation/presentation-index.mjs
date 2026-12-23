export const appsFeaturesUnitPresentationIndex = {
  category: 'apps:features:unit:presentation:index',
  pattern: 'apps/*/src/features/{*,*/modules/*}/presentation/index.ts',
  capture: ['app', 'unit'],
  allow: [
    '@acme-<app>/features/<unit>/presentation/*.controller',
    '@acme-<app>/features/<unit>/presentation/dto',
    '@acme-<app>/features/<unit>/presentation/filters',
  ],
};
