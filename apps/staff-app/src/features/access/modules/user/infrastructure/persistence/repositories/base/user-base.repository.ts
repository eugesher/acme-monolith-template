import { UserPersistenceHost } from '../../host/user-persistence.host';
import type { IUserDisableUpdateQuery, IUserEnableUpdateQuery } from '../../../../outbound';

export abstract class UserBaseRepository extends UserPersistenceHost {
  public async update(query: IUserDisableUpdateQuery | IUserEnableUpdateQuery): Promise<void> {
    const { id, status } = query;

    await this.staffUserRepository.update({ id }, { status });
  }
}
