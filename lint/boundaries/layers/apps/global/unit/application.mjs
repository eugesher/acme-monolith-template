export const appsGlobalUnitApplication = {
  category: 'apps:global:unit:application',
  pattern: 'apps/*/src/global/*/application/**',
  capture: ['app', 'unit'],
  allow: [
    '@acme-libs/domain',
    '@acme-libs/kernel',
    '@acme-libs/toolkit',

    '@acme-<app>/contracts',

    '@acme-<app>/global/<unit>/outbound/**',

    '@acme-<app>/global/<unit>/application',
  ],
};
