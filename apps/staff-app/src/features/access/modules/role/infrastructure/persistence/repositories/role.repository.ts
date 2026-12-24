import { Injectable, type ClassProvider } from '@nestjs/common';
import { In } from 'typeorm';

import { MysqlErrorHelper } from '@acme-libs/database';
import type { Nullable } from '@acme-libs/toolkit';
import type { StaffRole } from '@acme-staff/common/entities';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleAggregate, type IRoleCandidate } from '../../../domain';
import { ROLE_REPOSITORY_PORT, type IRoleRepositoryPort } from '../../../outbound';
import { RolePersistenceHost } from '../host/role-persistence.host';

@Injectable()
export class RoleRepository extends RolePersistenceHost implements IRoleRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IRoleRepositoryPort> = {
    provide: ROLE_REPOSITORY_PORT,
    useClass: RoleRepository,
  };

  public async lockOne(roleId: string): Promise<Nullable<RoleAggregate>> {
    const roleRow = await this.createStaffRoleBuilder().forLockOne(roleId).getOne();

    return roleRow && RoleRepository.toRole(roleRow);
  }

  public async insert(candidate: IRoleCandidate): Promise<Nullable<RoleAggregate>> {
    const { name, description, permissionCodes } = candidate;
    const roleId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.staffRoleRepository.insertOne({ name, description }),
    );

    if (roleId === null) {
      return null;
    }

    await this.insertRolePermissions(roleId, permissionCodes);

    return await this.findStored(roleId);
  }

  public async update(role: RoleAggregate): Promise<RoleAggregate> {
    const { id: roleId, pendingChanges } = role;
    const { addedCodes, removedCodes } = pendingChanges;

    if (removedCodes.length > 0) {
      await this.staffRolePermissionRepository.delete({ roleId, code: In(removedCodes) });
    }

    await this.insertRolePermissions(roleId, addedCodes);

    return await this.findStored(roleId);
  }

  private static toRole(roleRow: StaffRole): RoleAggregate {
    const { id, name, description, createdAt, rolePermissions } = roleRow;

    return RoleAggregate.reconstitute({
      id,
      name,
      description,
      createdAt,
      permissionCodes: rolePermissions.map(({ code }) => code),
    });
  }

  private async insertRolePermissions(
    roleId: string,
    codes: readonly PermissionCodeEnum[],
  ): Promise<void> {
    if (codes.length === 0) {
      return;
    }

    await this.staffRolePermissionRepository.insert(codes.map((code) => ({ roleId, code })));
  }

  private async findStored(roleId: string): Promise<RoleAggregate> {
    const roleRow = await this.createStaffRoleBuilder().forOne(roleId).getOneOrFail();

    return RoleRepository.toRole(roleRow);
  }
}
