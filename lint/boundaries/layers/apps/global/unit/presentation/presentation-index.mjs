export const appsGlobalUnitPresentationIndex = {
  category: 'apps:global:unit:presentation:index',
  pattern: 'apps/*/src/global/*/presentation/index.ts',
  capture: ['app', 'unit'],
  allow: ['@acme-<app>/global/<unit>/presentation/*.facade'],
};
