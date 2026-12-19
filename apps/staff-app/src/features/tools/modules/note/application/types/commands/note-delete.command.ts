import type { Maybe } from '@acme-libs/toolkit';

export interface INoteDeleteCommand {
  noteId: string;
  authorId: string;
  expectedVersion: Maybe<number>;
}
