export const libsLayersApplication = {
  category: 'libs',
  files: '{application,*/application}/**',
  allow: [
    '@acme-libs/contracts/observability',

    '@acme-libs/<lib>/application',
    '@acme-libs/<lib>/outbound',
  ],
};
