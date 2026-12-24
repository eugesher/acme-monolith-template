import type { Maybe } from '@acme-libs/toolkit';

export interface INoteUpdate {
  title: Maybe<string>;
  body: Maybe<string>;
  editorId: string;
}
