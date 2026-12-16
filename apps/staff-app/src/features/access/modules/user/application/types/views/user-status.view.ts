import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserStatusView {
  readonly id: string;
  readonly status: UserStatusEnum;
}
