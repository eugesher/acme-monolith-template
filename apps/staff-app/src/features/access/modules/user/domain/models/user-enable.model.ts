import { UserStatusEnum } from '@acme-libs/kernel';

import { UserAggregate } from '../aggregates/user.aggregate';
import type { IUserReconstitute } from '../types';

export class UserEnableModel extends UserAggregate {
  public static reconstitute(this: void, record: IUserReconstitute): UserEnableModel {
    return new UserEnableModel(record);
  }

  public enable(): boolean {
    if (this.status === UserStatusEnum.ACTIVE) {
      return false;
    }

    this.status = UserStatusEnum.ACTIVE;

    return true;
  }
}
