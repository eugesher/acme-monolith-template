import type { PortToken } from '@acme-libs/toolkit';

import type { TagSubjectAggregate } from '../../domain';
import type { ITagCommonSubjectQuery } from '../types';

export interface ITagCommonRepositoryPort {
  findOne(query: ITagCommonSubjectQuery): Promise<TagSubjectAggregate>;
  update(tagSubject: TagSubjectAggregate): Promise<TagSubjectAggregate>;
}

export const TAG_COMMON_REPOSITORY_PORT: PortToken<ITagCommonRepositoryPort> = Symbol(
  'TAG_COMMON_REPOSITORY_PORT',
);
