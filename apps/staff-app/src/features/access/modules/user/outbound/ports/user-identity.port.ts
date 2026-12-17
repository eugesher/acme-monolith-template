import type { IUserIdentityIsManagerCommand } from '../types';

export interface IUserIdentityPort {
  isManager(command: IUserIdentityIsManagerCommand): Promise<boolean>;
}

export const USER_IDENTITY_PORT = Symbol('USER_IDENTITY_PORT');
