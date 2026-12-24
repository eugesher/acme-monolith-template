import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { ITagListQuery, ITagView } from '../types';

export interface ITagReadRepositoryPort {
  list(query: ITagListQuery): Promise<[ITagView[], number]>;
  findOne(tagId: string): Promise<Nullable<ITagView>>;
}

export const TAG_READ_REPOSITORY_PORT: PortToken<ITagReadRepositoryPort> = Symbol(
  'TAG_READ_REPOSITORY_PORT',
);
