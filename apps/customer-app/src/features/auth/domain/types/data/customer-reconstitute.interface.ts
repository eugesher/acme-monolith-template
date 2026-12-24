import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface ICustomerReconstitute {
  id: string;
  email: string;
  passwordHash: string;
  status: AccountStatusEnum;
  createdAt: Date;
}
