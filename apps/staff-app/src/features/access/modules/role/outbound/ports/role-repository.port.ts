import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IRoleCandidate, RoleAggregate } from '../../domain';

export interface IRoleRepositoryPort {
  lockOne(roleId: string): Promise<Nullable<RoleAggregate>>;
  insert(candidate: IRoleCandidate): Promise<Nullable<RoleAggregate>>;
  update(role: RoleAggregate): Promise<RoleAggregate>;
}

export const ROLE_REPOSITORY_PORT: PortToken<IRoleRepositoryPort> = Symbol('ROLE_REPOSITORY_PORT');
