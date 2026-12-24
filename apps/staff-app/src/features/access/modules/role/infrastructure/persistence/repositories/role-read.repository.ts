import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type { StaffRole } from '@acme-staff/common/entities';

import {
  ROLE_READ_REPOSITORY_PORT,
  type IRoleReadRepositoryPort,
  type IRoleView,
} from '../../../outbound';
import { RolePersistenceHost } from '../host/role-persistence.host';

@Injectable()
export class RoleReadRepository extends RolePersistenceHost implements IRoleReadRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IRoleReadRepositoryPort> = {
    provide: ROLE_READ_REPOSITORY_PORT,
    useClass: RoleReadRepository,
  };

  public async list(): Promise<IRoleView[]> {
    const roleRows = await this.createStaffRoleBuilder().forList().getMany();

    return roleRows.map((roleRow) => RoleReadRepository.toView(roleRow));
  }

  public async findOne(roleId: string): Promise<Nullable<IRoleView>> {
    const roleRow = await this.createStaffRoleBuilder().forOne(roleId).getOne();

    return roleRow && RoleReadRepository.toView(roleRow);
  }

  private static toView(roleRow: StaffRole): IRoleView {
    const { id, name, description, createdAt, rolePermissions } = roleRow;

    return {
      id,
      name,
      description,
      permissionCodes: rolePermissions.map(({ code }) => code).sort(),
      createdAt: createdAt.toISOString(),
    };
  }
}
