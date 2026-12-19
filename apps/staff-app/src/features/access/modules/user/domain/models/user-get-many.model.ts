import { UserAggregate } from '../aggregates/user.aggregate';
import type { IUserGetManyReconstitute, IUserSnapshot } from '../types';

export class UserGetManyModel extends UserAggregate {
  public static toViewData(record: IUserGetManyReconstitute): IUserSnapshot[] {
    const { users, userRoles } = record;

    return users.map((user) => {
      const ownUserRoles = userRoles.filter((userRole) => userRole.userId === user.id);
      const model = new UserGetManyModel({ ...user, userRoles: ownUserRoles });

      return model.toSnapshot();
    });
  }
}
