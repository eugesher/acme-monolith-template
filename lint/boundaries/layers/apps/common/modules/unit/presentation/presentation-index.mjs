export const appsCommonModulesUnitPresentationIndex = {
  category: 'apps:common:modules:unit:presentation:index',
  pattern: 'apps/*/src/common/modules/*/presentation/index.ts',
  capture: ['app', 'unit'],
  allow: ['@acme-<app>/common/modules/<unit>/presentation/*.facade'],
};
