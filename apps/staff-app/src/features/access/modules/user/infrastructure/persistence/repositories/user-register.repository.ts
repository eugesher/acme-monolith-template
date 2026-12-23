import { Injectable, type ClassProvider } from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';

import {
  USER_REGISTER_REPOSITORY_PORT,
  UserRegisterInsertOutcomeEnum,
  type IUserRegisterInsertQuery,
  type IUserRegisterInsertRecord,
  type IUserRegisterRecord,
  type IUserRegisterRepositoryPort,
  type IUserRegisterRoleRecord,
  type IUserRegisterUserRoleInsertQuery,
} from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserRegisterRepository
  extends UserPersistenceHost
  implements IUserRegisterRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IUserRegisterRepositoryPort> = {
    provide: USER_REGISTER_REPOSITORY_PORT,
    useClass: UserRegisterRepository,
  };

  public async insert(query: IUserRegisterInsertQuery): Promise<IUserRegisterInsertRecord> {
    const userId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.staffUserRepository.insertOne(query),
    );

    if (userId === null) {
      return { outcome: UserRegisterInsertOutcomeEnum.DUPLICATE };
    }

    return { outcome: UserRegisterInsertOutcomeEnum.INSERTED, id: userId };
  }

  public async findRoles(roleIds: readonly string[]): Promise<IUserRegisterRoleRecord[]> {
    if (roleIds.length === 0) {
      return [];
    }

    return await this.createStaffRoleBuilder().forMany(roleIds).getMany();
  }

  public async insertUserRoles(queries: IUserRegisterUserRoleInsertQuery[]): Promise<void> {
    if (queries.length === 0) {
      return;
    }

    await this.staffUserRoleRepository.insert(queries);
  }

  public async findInserted(userId: string): Promise<IUserRegisterRecord> {
    return await this.createStaffUserBuilder().forOne(userId).getOneOrFail();
  }
}
