export const libsLayersPresentationDriver = {
  category: 'libs',
  files: '{presentation,*/presentation}/*.{controller,facade}.ts',
  allow: ['@acme-libs/<lib>/application', '@acme-libs/<lib>/outbound'],
};
