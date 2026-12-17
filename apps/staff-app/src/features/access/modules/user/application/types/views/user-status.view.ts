import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserStatusView {
  id: string;
  status: UserStatusEnum;
}
