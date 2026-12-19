import type {
  IAuthRegisterInsertQuery,
  IAuthRegisterInsertRecord,
  IAuthRegisterRecord,
} from '../types';

export interface IAuthRegisterRepositoryPort {
  insert(query: IAuthRegisterInsertQuery): Promise<IAuthRegisterInsertRecord>;
  findInserted(customerId: string): Promise<IAuthRegisterRecord>;
}

export const AUTH_REGISTER_REPOSITORY_PORT = Symbol('AUTH_REGISTER_REPOSITORY_PORT');
