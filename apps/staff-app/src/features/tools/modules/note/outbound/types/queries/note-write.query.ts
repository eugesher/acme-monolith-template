import type { Note } from '@acme-staff/common/entities';

export interface INoteWriteUpdateQuery extends Pick<
  Note,
  'id' | 'title' | 'body' | 'resolved' | 'version'
> {
  versionAsRead: number;
}
