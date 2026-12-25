export const libsLocalStorageTransactionalShell = {
  category: 'libs',
  lib: 'local-storage',
  files: 'transactional/shell/**',
  allow: [
    '@nestjs-cls/transactional',
    '@nestjs-cls/transactional-adapter-typeorm',
    'nestjs-cls',
    'typeorm',
  ],
};
