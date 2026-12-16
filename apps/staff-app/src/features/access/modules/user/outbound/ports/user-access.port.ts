export interface IUserAccessPort {
  isManager(userId: string): Promise<boolean>;
}

export const USER_ACCESS_PORT = Symbol('USER_ACCESS_PORT');
