import { UserAggregate } from '../aggregates/user.aggregate';
import type { IUserReconstitute } from '../types';

export class UserGetOneModel extends UserAggregate {
  public static reconstitute(this: void, record: IUserReconstitute): UserGetOneModel {
    return new UserGetOneModel(record);
  }
}
