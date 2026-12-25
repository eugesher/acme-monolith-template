export const libsLayersShell = {
  category: 'libs',
  files: '{shell,*/shell}/**',
  allow: [
    '@nestjs/common',

    '@acme-libs/observability',
    '@acme-libs/contracts/observability',

    '@acme-libs/<lib>/application',
    '@acme-libs/<lib>/infrastructure',
    '@acme-libs/<lib>/outbound',
    '@acme-libs/<lib>/presentation',
  ],
};
