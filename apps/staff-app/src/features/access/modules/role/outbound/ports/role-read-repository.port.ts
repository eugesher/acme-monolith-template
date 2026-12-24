import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IRoleView } from '../types';

export interface IRoleReadRepositoryPort {
  list(): Promise<IRoleView[]>;
  findOne(roleId: string): Promise<Nullable<IRoleView>>;
}

export const ROLE_READ_REPOSITORY_PORT: PortToken<IRoleReadRepositoryPort> = Symbol(
  'ROLE_READ_REPOSITORY_PORT',
);
