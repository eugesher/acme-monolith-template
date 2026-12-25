export const libsDatabaseOrmInfrastructure = {
  category: 'libs',
  lib: 'database',
  files: 'orm/infrastructure/**',
  allow: [
    '@nestjs-cls/transactional',
    '@nestjs-cls/transactional-adapter-typeorm',
    'typeorm',

    '@acme-libs/<lib>/repository',
  ],
};
