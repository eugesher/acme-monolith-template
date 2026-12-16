import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserStaffUserStatusCreate {
  userId: string;
  status: UserStatusEnum;
}
