import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface IUserReconstitute {
  id: string;
  email: string;
  status: AccountStatusEnum;
  createdAt: Date;
  updatedAt: Date;
  roleIds: readonly string[];
}
