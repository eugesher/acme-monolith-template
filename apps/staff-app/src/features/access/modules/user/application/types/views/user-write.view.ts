import type { UserAggregate } from '../../../domain';

export interface IUserWriteView<TUser extends UserAggregate> {
  user: TUser;
  isChanged: boolean;
}
