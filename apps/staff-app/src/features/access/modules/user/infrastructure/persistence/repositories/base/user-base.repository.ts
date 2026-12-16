import { UserPersistenceHost } from '../../host/user-persistence.host';
import type {
  IUserDisableStaffUserUpdateQuery,
  IUserEnableStaffUserUpdateQuery,
} from '../../../../outbound';

export abstract class UserBaseRepository extends UserPersistenceHost {
  public async updateStatus(
    query: IUserDisableStaffUserUpdateQuery | IUserEnableStaffUserUpdateQuery,
  ): Promise<boolean> {
    const { id, status } = query;
    const updateResult = await this.staffUserRepository.update({ id }, { status });

    return updateResult.affected === 1;
  }
}
