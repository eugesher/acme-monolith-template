import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserGetManyReconstitute {
  users: {
    id: string;
    email: string;
    status: UserStatusEnum;
    createdAt: Date;
    updatedAt: Date;
  }[];
  userRoles: { userId: string; roleId: string }[];
}
