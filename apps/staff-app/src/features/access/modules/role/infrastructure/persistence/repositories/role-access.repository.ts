import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  ROLE_ACCESS_REPOSITORY_PORT,
  type IRoleAccessRecord,
  type IRoleAccessRepositoryPort,
} from '../../../outbound';
import { RolePersistenceHost } from '../host/role-persistence.host';

@Injectable()
export class RoleAccessRepository extends RolePersistenceHost implements IRoleAccessRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IRoleAccessRepositoryPort> = {
    provide: ROLE_ACCESS_REPOSITORY_PORT,
    useClass: RoleAccessRepository,
  };

  public async findOne(roleId: string): Promise<Nullable<IRoleAccessRecord>> {
    return await this.createStaffRoleBuilder().forOne(roleId).getOne();
  }
}
