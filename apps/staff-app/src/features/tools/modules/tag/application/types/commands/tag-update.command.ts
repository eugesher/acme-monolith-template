import type { Maybe } from '@acme-libs/toolkit';

export interface ITagUpdateCommand {
  tagId: string;
  name: Maybe<string>;
}
