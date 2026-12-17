export const libs = [
  {
    category: 'libs',
    pattern: 'libs/*/src/**',
    capture: ['lib', 'file'],
    allow: ['@acme-libs/contracts/<lib>'],
  },
  {
    category: 'libs',
    files:
      '!{shell,*/shell,application,*/application,infrastructure,*/infrastructure,outbound,*/outbound,presentation,*/presentation}/**',
    allow: ['@acme-libs/<lib>'],
  },
];
