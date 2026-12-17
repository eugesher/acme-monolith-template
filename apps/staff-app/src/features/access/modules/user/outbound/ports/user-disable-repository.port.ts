import type { IUserDisableUpdateQuery } from '../types';

export interface IUserDisableRepositoryPort {
  update(query: IUserDisableUpdateQuery): Promise<void>;
}

export const USER_DISABLE_REPOSITORY_PORT = Symbol('USER_DISABLE_REPOSITORY_PORT');
