import { logLineSelectors } from '../syntax/log-line.selectors.mjs';
import { primitiveDependencySelectors } from '../syntax/primitive-dependency.selectors.mjs';
import { sourceSelectors } from '../syntax/source.selectors.mjs';
import { technicalNameSelectorsWithout } from '../syntax/technical-name.selectors.mjs';

const modules = [
  { folder: '{apps,core,libs}', subjects: [] },
  { folder: 'apps/*/src/features/queue', subjects: ['job', 'queue'] },
  { folder: 'core/modules/src/idempotency', subjects: ['ttl'] },
  { folder: 'libs/cache', subjects: ['ttl'] },
];

export const innerLayers = modules.flatMap(({ folder, subjects }) => {
  const selectors = [...sourceSelectors, ...technicalNameSelectorsWithout(subjects)];

  return [
    {
      files: [`${folder}/**/{domain,outbound}/**/*.ts`],
      rules: { 'no-restricted-syntax': ['error', ...selectors] },
    },
    {
      files: [`${folder}/**/application/**/*.ts`],
      rules: {
        'no-restricted-syntax': [
          'error',
          ...selectors,
          ...logLineSelectors,
          ...primitiveDependencySelectors,
        ],
      },
    },
  ];
});
