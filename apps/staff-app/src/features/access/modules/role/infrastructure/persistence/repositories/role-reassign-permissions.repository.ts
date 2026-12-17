import { Injectable, type ClassProvider } from '@nestjs/common';
import { In } from 'typeorm';

import type { Nullable } from '@acme-libs/toolkit';

import {
  ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT,
  type IRoleReassignPermissionsDeleteQuery,
  type IRoleReassignPermissionsInsertQuery,
  type IRoleReassignPermissionsRecord,
  type IRoleReassignPermissionsRepositoryPort,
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

  public async lockOne(roleId: string): Promise<Nullable<IRoleReassignPermissionsRecord>> {
    return await this.createStaffRoleBuilder().forLockOne(roleId).getOne();
  }

  public async insertRolePermissions(query: IRoleReassignPermissionsInsertQuery): Promise<void> {
    const { roleId, codes } = query;

    if (codes.length === 0) {
      return;
    }

    const rolePermissionRows = codes.map((code) => ({ roleId, code }));

    await this.staffRolePermissionRepository.insert(rolePermissionRows);
  }

  public async deleteRolePermissions(query: IRoleReassignPermissionsDeleteQuery): Promise<void> {
    const { roleId, codes } = query;

    if (codes.length === 0) {
      return;
    }

    await this.staffRolePermissionRepository.delete({ roleId, code: In(codes) });
  }
}
