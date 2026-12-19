import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IAuthCandidateInsertPayload {
  readonly email: string;
  readonly passwordHash: string;
  readonly status: UserStatusEnum;
}
