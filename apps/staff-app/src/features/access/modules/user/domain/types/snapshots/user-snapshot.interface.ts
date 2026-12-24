import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface IUserSnapshot {
  readonly id: string;
  readonly email: string;
  readonly status: AccountStatusEnum;
  readonly roleIds: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}
