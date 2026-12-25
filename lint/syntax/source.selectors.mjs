import { awaitedArgumentSelectors } from './awaited-argument.selectors.mjs';
import { barrelBypassSelectors } from './barrel-bypass.selectors.mjs';
import { moduleConstTypeSelectors } from './module-const-type.selectors.mjs';

export const sourceSelectors = [
  ...barrelBypassSelectors,
  ...awaitedArgumentSelectors,
  ...moduleConstTypeSelectors,
];
