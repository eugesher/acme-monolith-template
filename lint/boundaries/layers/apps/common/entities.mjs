export const appsCommonEntities = {
  category: 'apps:common:entities',
  pattern: 'apps/*/src/common/entities/**',
  capture: ['app'],
  allow: ['typeorm', '@acme-core/domain', '@acme-<app>/contracts', '@acme-<app>/common/entities'],
};
