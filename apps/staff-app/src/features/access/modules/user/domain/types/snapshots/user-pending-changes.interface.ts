import type { Nullable } from '@acme-libs/toolkit';
import type { AccountStatusEnum } from '@acme-core/domain/account';

export interface IUserPendingChanges {
  readonly status: Nullable<AccountStatusEnum>;
  readonly addedRoleIds: readonly string[];
  readonly removedRoleIds: readonly string[];
}
