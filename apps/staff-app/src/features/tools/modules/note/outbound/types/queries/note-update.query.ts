import type { NoteRevision } from '@acme-staff/common/entities';

export type INoteUpdateInsertRevisionQuery = Pick<
  NoteRevision,
  | 'noteId'
  | 'noteVersion'
  | 'titleBefore'
  | 'titleAfter'
  | 'bodyBefore'
  | 'bodyAfter'
  | 'editorId'
  | 'correlationId'
>;
