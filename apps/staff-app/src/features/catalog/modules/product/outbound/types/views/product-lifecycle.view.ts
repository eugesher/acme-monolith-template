import type { Maybe } from '@acme-libs/toolkit';

import type { ProductLifecycleArchiveOutcomeEnum } from '../enums/product-lifecycle-archive-outcome.enum';

export interface IProductLifecycleArchiveView {
  outcome: ProductLifecycleArchiveOutcomeEnum;
  currentVersion: Maybe<number>;
}
