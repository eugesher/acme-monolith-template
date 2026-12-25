export const libsDatabaseOrmShell = {
  category: 'libs',
  lib: 'database',
  files: 'orm/shell/**',
  allow: [
    '@nestjs/config',
    '@nestjs/typeorm',

    '@acme-libs/config',
    '@acme-libs/local-storage',

    '@acme-libs/<lib>/naming',
  ],
};
