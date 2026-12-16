import type { IUserEnableStaffUserUpdateQuery } from '../types';

export interface IUserEnableRepositoryPort {
  updateStatus(query: IUserEnableStaffUserUpdateQuery): Promise<boolean>;
}

export const USER_ENABLE_REPOSITORY_PORT = Symbol('USER_ENABLE_REPOSITORY_PORT');
