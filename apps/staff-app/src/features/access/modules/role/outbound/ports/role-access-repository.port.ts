import type { Nullable } from '@acme-libs/toolkit';

import type { IRoleAccessRecord } from '../types';

export interface IRoleAccessRepositoryPort {
  findOne(roleId: string): Promise<Nullable<IRoleAccessRecord>>;
}

export const ROLE_ACCESS_REPOSITORY_PORT = Symbol('ROLE_ACCESS_REPOSITORY_PORT');
