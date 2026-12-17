import type { IRoleGetManyRecord } from '../types';

export interface IRoleGetManyRepositoryPort {
  list(): Promise<IRoleGetManyRecord[]>;
}

export const ROLE_GET_MANY_REPOSITORY_PORT = Symbol('ROLE_GET_MANY_REPOSITORY_PORT');
