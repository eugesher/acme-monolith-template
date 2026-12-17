import { Injectable, type ClassProvider } from '@nestjs/common';
import { In } from 'typeorm';

import {
  USER_REASSIGN_ROLES_REPOSITORY_PORT,
  type IUserReassignRolesDeleteQuery,
  type IUserReassignRolesInsertQuery,
  type IUserReassignRolesRepositoryPort,
  type IUserReassignRolesRoleRecord,
} from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserReassignRolesRepository
  extends UserPersistenceHost
  implements IUserReassignRolesRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IUserReassignRolesRepositoryPort> = {
    provide: USER_REASSIGN_ROLES_REPOSITORY_PORT,
    useClass: UserReassignRolesRepository,
  };

  public async findRoles(roleIds: readonly string[]): Promise<IUserReassignRolesRoleRecord[]> {
    if (roleIds.length === 0) {
      return [];
    }

    return await this.createStaffRoleBuilder().forMany(roleIds).getMany();
  }

  public async insertUserRoles(query: IUserReassignRolesInsertQuery): Promise<void> {
    const { userId, roleIds } = query;

    if (roleIds.length === 0) {
      return;
    }

    const userRoleRows = roleIds.map((roleId) => ({ userId, roleId }));

    await this.staffUserRoleRepository.insert(userRoleRows);
  }

  public async deleteUserRoles(query: IUserReassignRolesDeleteQuery): Promise<void> {
    const { userId, roleIds } = query;

    if (roleIds.length === 0) {
      return;
    }

    await this.staffUserRoleRepository.delete({ userId, roleId: In(roleIds) });
  }
}
