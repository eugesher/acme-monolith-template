import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface ICustomerSnapshot {
  readonly id: string;
  readonly email: string;
  readonly status: AccountStatusEnum;
  readonly createdAt: string;
}
