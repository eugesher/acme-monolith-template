import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT,
  type IRoleReassignPermissionsRepositoryPort,
  type IRoleReassignPermissionsRolePermissionInsertQuery,
  type IRoleReassignPermissionsRoleRecord,
} from '../../../outbound';
import { RolePersistenceHost } from '../host/role-persistence.host';

@Injectable()
export class RoleReassignPermissionsRepository
  extends RolePersistenceHost
  implements IRoleReassignPermissionsRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IRoleReassignPermissionsRepositoryPort> = {
    provide: ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT,
    useClass: RoleReassignPermissionsRepository,
  };

  public async lockRole(id: string): Promise<Nullable<IRoleReassignPermissionsRoleRecord>> {
    return await this.createStaffRoleBuilder().forLockOne(id).getOne();
  }

  public async deleteRolePermissions(roleId: string): Promise<void> {
    await this.staffRolePermissionRepository.delete({ roleId });
  }

  public async insertRolePermissions(
    queries: IRoleReassignPermissionsRolePermissionInsertQuery[],
  ): Promise<void> {
    if (queries.length === 0) {
      return;
    }

    await this.staffRolePermissionRepository.insert(queries);
  }
}
