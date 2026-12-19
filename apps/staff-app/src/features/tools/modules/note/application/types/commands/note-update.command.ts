import type { Maybe } from '@acme-libs/toolkit';

export interface INoteUpdateCommand {
  noteId: string;
  title: Maybe<string>;
  body: Maybe<string>;
  authorId: string;
  expectedVersion: Maybe<number>;
}
