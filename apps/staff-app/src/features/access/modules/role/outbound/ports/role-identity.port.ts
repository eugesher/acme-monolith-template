import type { IRoleIdentityIsManagerCommand } from '../types';

export interface IRoleIdentityPort {
  isManager(command: IRoleIdentityIsManagerCommand): Promise<boolean>;
}

export const ROLE_IDENTITY_PORT = Symbol('ROLE_IDENTITY_PORT');
