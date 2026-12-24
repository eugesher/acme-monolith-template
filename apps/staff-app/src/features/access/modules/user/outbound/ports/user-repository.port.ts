import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IUserCandidate, UserAggregate } from '../../domain';

export interface IUserRepositoryPort {
  lockOne(userId: string): Promise<Nullable<UserAggregate>>;
  insert(candidate: IUserCandidate): Promise<Nullable<UserAggregate>>;
  update(user: UserAggregate): Promise<UserAggregate>;
}

export const USER_REPOSITORY_PORT: PortToken<IUserRepositoryPort> = Symbol('USER_REPOSITORY_PORT');
