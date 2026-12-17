import type { Nullable } from '@acme-libs/toolkit';

import type { IUserAccessRecord } from '../types';

export interface IUserAccessRepositoryPort {
  lockOne(userId: string): Promise<Nullable<IUserAccessRecord>>;
}

export const USER_ACCESS_REPOSITORY_PORT = Symbol('USER_ACCESS_REPOSITORY_PORT');
