import { join } from 'path';
import typescriptEslint from 'typescript-eslint';

import { awaitedArgumentSelectors } from '../syntax/awaited-argument.selectors.mjs';
import { barrelBypassSelectors } from '../syntax/barrel-bypass.selectors.mjs';
import { moduleConstTypeSelectors } from '../syntax/module-const-type.selectors.mjs';

export const typescript = {
  files: ['**/*.ts'],
  extends: [
    ...typescriptEslint.configs.strictTypeChecked,
    ...typescriptEslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    parserOptions: {
      projectService: true,
      tsconfigRootDir: join(import.meta.dirname, '../..'),
    },
  },
  rules: {
    '@typescript-eslint/explicit-member-accessibility': [
      'error',
      { overrides: { constructors: 'off' } },
    ],
    '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    '@typescript-eslint/no-extraneous-class': [
      'error',
      { allowStaticOnly: true, allowWithDecorator: true },
    ],
    '@typescript-eslint/no-invalid-void-type': ['error', { allowAsThisParameter: true }],
    '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    '@typescript-eslint/naming-convention': [
      'error',
      {
        selector: 'interface',
        format: ['PascalCase'],
        custom: { regex: '^I[A-Z]', match: true },
      },
      {
        selector: 'enum',
        format: ['PascalCase'],
        custom: { regex: '[A-Za-z]Enum$', match: true },
      },
      {
        selector: 'classProperty',
        modifiers: ['static', 'readonly'],
        format: ['UPPER_CASE'],
      },
    ],
    '@typescript-eslint/promise-function-async': ['error', { checkArrowFunctions: false }],
    '@typescript-eslint/return-await': ['error', 'always'],
    'no-restricted-syntax': [
      'error',
      ...barrelBypassSelectors,
      ...awaitedArgumentSelectors,
      ...moduleConstTypeSelectors,
    ],
  },
};
