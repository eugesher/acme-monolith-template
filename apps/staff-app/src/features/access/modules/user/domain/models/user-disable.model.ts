import { UserStatusEnum } from '@acme-libs/kernel';

import { UserAggregate } from '../aggregates/user.aggregate';
import { UserSelfDisableException } from '../errors';
import type { IUserReconstitute } from '../types';

export class UserDisableModel extends UserAggregate {
  public static assertNotSelf(userId: string, actorId: string): void {
    if (userId === actorId) {
      throw new UserSelfDisableException();
    }
  }

  public static reconstitute(this: void, record: IUserReconstitute): UserDisableModel {
    return new UserDisableModel(record);
  }

  public disable(): boolean {
    if (this.status === UserStatusEnum.DISABLED) {
      return false;
    }

    this.status = UserStatusEnum.DISABLED;

    return true;
  }
}
