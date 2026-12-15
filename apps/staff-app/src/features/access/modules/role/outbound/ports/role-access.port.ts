export interface IRoleAccessPort {
  lock(): Promise<void>;
  existsManager(): Promise<boolean>;
}

export const ROLE_ACCESS_PORT = Symbol('ROLE_ACCESS_PORT');
