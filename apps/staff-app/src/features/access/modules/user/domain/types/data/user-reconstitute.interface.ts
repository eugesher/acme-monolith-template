import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserReconstitute {
  id: string;
  email: string;
  status: UserStatusEnum;
  createdAt: Date;
  updatedAt: Date;
  userRoles: { roleId: string }[];
}
