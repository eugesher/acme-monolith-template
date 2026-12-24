import type { PortToken } from '@acme-libs/toolkit';

import type {
  ITagCommonLinkedTagView,
  ITagCommonListSubjectIdsQuery,
  ITagCommonSubjectQuery,
} from '../types';

export interface ITagCommonReadRepositoryPort {
  listTags(query: ITagCommonSubjectQuery): Promise<ITagCommonLinkedTagView[]>;
  listSubjectIds(query: ITagCommonListSubjectIdsQuery): Promise<string[]>;
  lockTags(tagIds: readonly string[]): Promise<ITagCommonLinkedTagView[]>;
}

export const TAG_COMMON_READ_REPOSITORY_PORT: PortToken<ITagCommonReadRepositoryPort> = Symbol(
  'TAG_COMMON_READ_REPOSITORY_PORT',
);
