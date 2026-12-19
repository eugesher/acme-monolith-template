import type {
  IUserGetManyListQuery,
  IUserGetManyRecord,
  IUserGetManyUserRoleRecord,
} from '../types';

export interface IUserGetManyRepositoryPort {
  list(query: IUserGetManyListQuery): Promise<IUserGetManyRecord>;
  findUserRoles(userIds: readonly string[]): Promise<IUserGetManyUserRoleRecord[]>;
}

export const USER_GET_MANY_REPOSITORY_PORT = Symbol('USER_GET_MANY_REPOSITORY_PORT');
