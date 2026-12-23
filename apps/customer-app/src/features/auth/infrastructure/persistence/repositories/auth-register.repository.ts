import { Injectable, type ClassProvider } from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';

import {
  AUTH_REGISTER_REPOSITORY_PORT,
  AuthRegisterInsertOutcomeEnum,
  type IAuthRegisterInsertQuery,
  type IAuthRegisterInsertRecord,
  type IAuthRegisterRecord,
  type IAuthRegisterRepositoryPort,
} from '../../../outbound';
import { AuthPersistenceHost } from '../host/auth-persistence.host';

@Injectable()
export class AuthRegisterRepository
  extends AuthPersistenceHost
  implements IAuthRegisterRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IAuthRegisterRepositoryPort> = {
    provide: AUTH_REGISTER_REPOSITORY_PORT,
    useClass: AuthRegisterRepository,
  };

  public async insert(query: IAuthRegisterInsertQuery): Promise<IAuthRegisterInsertRecord> {
    const customerId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.customerRepository.insertOne(query),
    );

    if (customerId === null) {
      return { outcome: AuthRegisterInsertOutcomeEnum.DUPLICATE };
    }

    return { outcome: AuthRegisterInsertOutcomeEnum.INSERTED, id: customerId };
  }

  public async findInserted(customerId: string): Promise<IAuthRegisterRecord> {
    return await this.createCustomerBuilder().forInserted(customerId).getOneOrFail();
  }
}
