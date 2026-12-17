import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IAuthCustomerCandidateInsertPayload {
  readonly email: string;
  readonly passwordHash: string;
  readonly status: UserStatusEnum;
}
