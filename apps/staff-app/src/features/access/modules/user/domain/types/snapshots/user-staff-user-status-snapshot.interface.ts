import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserStaffUserStatusSnapshot {
  readonly id: string;
  readonly status: UserStatusEnum;
}
