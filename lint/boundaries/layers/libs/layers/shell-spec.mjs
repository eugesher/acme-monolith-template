export const libsLayersShellSpec = {
  category: 'libs',
  files: '{shell,*/shell}/spec/**',
  allow: ['@nestjs/core', 'nestjs-pino', '@acme-libs/<lib>/shell'],
};
