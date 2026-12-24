import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface IUserCandidate {
  readonly email: string;
  readonly passwordHash: string;
  readonly status: AccountStatusEnum;
  readonly roleIds: readonly string[];
}
