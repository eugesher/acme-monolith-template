export interface IRoleAccessPort {
  isManager(userId: string): Promise<boolean>;
}

export const ROLE_ACCESS_PORT = Symbol('ROLE_ACCESS_PORT');
