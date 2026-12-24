import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { ITagCandidate, TagAggregate } from '../../domain';

export interface ITagRepositoryPort {
  lockOne(tagId: string): Promise<Nullable<TagAggregate>>;
  insert(candidate: ITagCandidate): Promise<Nullable<TagAggregate>>;
  update(tag: TagAggregate): Promise<Nullable<TagAggregate>>;
  delete(tag: TagAggregate): Promise<void>;
}

export const TAG_REPOSITORY_PORT: PortToken<ITagRepositoryPort> = Symbol('TAG_REPOSITORY_PORT');
