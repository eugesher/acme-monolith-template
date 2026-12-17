export const libsShell = {
  category: 'libs',
  files: '{shell,*/shell}/**',
  allow: [
    '@acme-libs/<lib>/application',
    '@acme-libs/<lib>/infrastructure',
    '@acme-libs/<lib>/presentation',
    '@acme-libs/<lib>/shell',
  ],
};
