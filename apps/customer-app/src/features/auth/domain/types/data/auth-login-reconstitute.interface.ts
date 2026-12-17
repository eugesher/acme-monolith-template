import type { UserStatusEnum } from '@acme-libs/kernel';

export interface IAuthLoginReconstitute {
  id: string;
  passwordHash: string;
  status: UserStatusEnum;
}
