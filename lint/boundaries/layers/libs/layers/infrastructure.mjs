export const libsLayersInfrastructure = {
  category: 'libs',
  files: '{infrastructure,*/infrastructure}/**',
  allow: ['@nestjs/common', '@acme-libs/<lib>/infrastructure', '@acme-libs/<lib>/outbound'],
};
