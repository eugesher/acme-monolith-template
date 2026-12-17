import type {
  IUserRegisterInsertQuery,
  IUserRegisterInsertRecord,
  IUserRegisterRecord,
  IUserRegisterRoleRecord,
  IUserRegisterUserRoleInsertQuery,
} from '../types';

export interface IUserRegisterRepositoryPort {
  insert(query: IUserRegisterInsertQuery): Promise<IUserRegisterInsertRecord>;
  findRoles(roleIds: readonly string[]): Promise<IUserRegisterRoleRecord[]>;
  insertUserRoles(queries: IUserRegisterUserRoleInsertQuery[]): Promise<void>;
  findInserted(userId: string): Promise<IUserRegisterRecord>;
}

export const USER_REGISTER_REPOSITORY_PORT = Symbol('USER_REGISTER_REPOSITORY_PORT');
