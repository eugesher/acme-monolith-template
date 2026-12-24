import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface ICustomerCandidate {
  readonly email: string;
  readonly passwordHash: string;
  readonly status: AccountStatusEnum;
}
