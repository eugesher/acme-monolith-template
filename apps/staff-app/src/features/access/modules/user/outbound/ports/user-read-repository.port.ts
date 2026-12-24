import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IUserListQuery, IUserRoleView, IUserView } from '../types';

export interface IUserReadRepositoryPort {
  list(query: IUserListQuery): Promise<[IUserView[], number]>;
  findOne(userId: string): Promise<Nullable<IUserView>>;
  findRoles(roleIds: readonly string[]): Promise<IUserRoleView[]>;
}

export const USER_READ_REPOSITORY_PORT: PortToken<IUserReadRepositoryPort> = Symbol(
  'USER_READ_REPOSITORY_PORT',
);
