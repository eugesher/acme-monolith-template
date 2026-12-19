import type { Maybe } from '@acme-libs/toolkit';

export interface INoteDeletePayload {
  readonly id: string;
  readonly versionAsRead: Maybe<number>;
}
