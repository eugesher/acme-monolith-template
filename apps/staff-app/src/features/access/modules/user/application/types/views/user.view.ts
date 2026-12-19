import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserView {
  id: string;
  email: string;
  status: UserStatusEnum;
  roleIds: readonly string[];
  createdAt: string;
  updatedAt: string;
}
