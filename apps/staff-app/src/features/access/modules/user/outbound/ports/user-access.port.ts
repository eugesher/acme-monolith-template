export interface IUserAccessPort {
  lock(): Promise<void>;
  existsManager(): Promise<boolean>;
}

export const USER_ACCESS_PORT = Symbol('USER_ACCESS_PORT');
