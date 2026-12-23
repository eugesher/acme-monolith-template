import { Injectable, type ClassProvider } from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';

import {
  ROLE_CREATE_REPOSITORY_PORT,
  RoleCreateInsertOutcomeEnum,
  type IRoleCreateInsertQuery,
  type IRoleCreateInsertRecord,
  type IRoleCreateRecord,
  type IRoleCreateRepositoryPort,
  type IRoleCreateRolePermissionInsertQuery,
} from '../../../outbound';
import { RolePersistenceHost } from '../host/role-persistence.host';

@Injectable()
export class RoleCreateRepository extends RolePersistenceHost implements IRoleCreateRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IRoleCreateRepositoryPort> = {
    provide: ROLE_CREATE_REPOSITORY_PORT,
    useClass: RoleCreateRepository,
  };

  public async insert(query: IRoleCreateInsertQuery): Promise<IRoleCreateInsertRecord> {
    const roleId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.staffRoleRepository.insertOne(query),
    );

    if (roleId === null) {
      return { outcome: RoleCreateInsertOutcomeEnum.DUPLICATE };
    }

    return { outcome: RoleCreateInsertOutcomeEnum.INSERTED, id: roleId };
  }

  public async insertRolePermissions(
    queries: IRoleCreateRolePermissionInsertQuery[],
  ): Promise<void> {
    if (queries.length === 0) {
      return;
    }

    await this.staffRolePermissionRepository.insert(queries);
  }

  public async findInserted(roleId: string): Promise<IRoleCreateRecord> {
    return await this.createStaffRoleBuilder().forOne(roleId).getOneOrFail();
  }
}
