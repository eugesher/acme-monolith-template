import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserStaffUserStatusUpdatePayload {
  readonly id: string;
  readonly status: UserStatusEnum;
}
