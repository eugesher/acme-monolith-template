import type { IUserEnableUpdateQuery } from '../types';

export interface IUserEnableRepositoryPort {
  update(query: IUserEnableUpdateQuery): Promise<void>;
}

export const USER_ENABLE_REPOSITORY_PORT = Symbol('USER_ENABLE_REPOSITORY_PORT');
