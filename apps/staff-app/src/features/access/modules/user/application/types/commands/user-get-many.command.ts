import type { Maybe } from '@acme-libs/toolkit';

export interface IUserGetManyCommand {
  page: Maybe<number>;
  limit: Maybe<number>;
}
