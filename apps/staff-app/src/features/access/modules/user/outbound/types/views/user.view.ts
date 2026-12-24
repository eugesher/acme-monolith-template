import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface IUserView {
  id: string;
  email: string;
  status: AccountStatusEnum;
  roleIds: readonly string[];
  createdAt: string;
  updatedAt: string;
}
