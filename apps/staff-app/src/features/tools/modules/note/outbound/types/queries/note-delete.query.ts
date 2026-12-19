import type { Maybe } from '@acme-libs/toolkit';
import type { Note } from '@acme-staff/common/entities';

export interface INoteDeleteQuery extends Pick<Note, 'id'> {
  versionAsRead: Maybe<number>;
}
