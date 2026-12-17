import { UserAggregate } from '../aggregates/user.aggregate';
import type { IUserReconstitute } from '../types';

export class UserRegisterModel extends UserAggregate {
  public static reconstitute(this: void, record: IUserReconstitute): UserRegisterModel {
    return new UserRegisterModel(record);
  }
}
