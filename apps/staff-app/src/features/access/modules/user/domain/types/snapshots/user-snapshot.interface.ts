import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserSnapshot {
  readonly id: string;
  readonly email: string;
  readonly status: UserStatusEnum;
  readonly roleIds: readonly string[];
}
