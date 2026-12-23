export const coreModulesUnitPresentationIndex = {
  category: 'core:modules:unit:presentation:index',
  pattern: 'core/modules/src/*/presentation/index.ts',
  capture: ['unit'],
  allow: ['@acme-core/modules/<unit>/presentation/*.facade'],
};
