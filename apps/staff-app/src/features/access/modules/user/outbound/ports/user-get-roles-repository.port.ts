import type { IUserGetRolesRecord } from '../types';

export interface IUserGetRolesRepositoryPort {
  findRoles(userId: string): Promise<IUserGetRolesRecord[]>;
}

export const USER_GET_ROLES_REPOSITORY_PORT = Symbol('USER_GET_ROLES_REPOSITORY_PORT');
