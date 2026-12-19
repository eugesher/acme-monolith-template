import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IUserUpdatePayload {
  readonly id: string;
  readonly status: UserStatusEnum;
}
