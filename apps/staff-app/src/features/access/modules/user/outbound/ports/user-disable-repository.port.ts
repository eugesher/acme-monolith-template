import type { IUserDisableStaffUserUpdateQuery } from '../types';

export interface IUserDisableRepositoryPort {
  updateStatus(query: IUserDisableStaffUserUpdateQuery): Promise<boolean>;
}

export const USER_DISABLE_REPOSITORY_PORT = Symbol('USER_DISABLE_REPOSITORY_PORT');
