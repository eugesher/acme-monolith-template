import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type { StaffUser } from '@acme-staff/common/entities';

import {
  USER_READ_REPOSITORY_PORT,
  type IUserListQuery,
  type IUserReadRepositoryPort,
  type IUserRoleView,
  type IUserView,
} from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserReadRepository extends UserPersistenceHost implements IUserReadRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IUserReadRepositoryPort> = {
    provide: USER_READ_REPOSITORY_PORT,
    useClass: UserReadRepository,
  };

  public async list(query: IUserListQuery): Promise<[IUserView[], number]> {
    const [userRows, total] = await this.createStaffUserBuilder().forList(query).getManyAndCount();
    const roleIdsByUser = await this.findRoleIdsByUser(userRows.map((userRow) => userRow.id));
    const users = userRows.map((userRow) =>
      UserReadRepository.toView(userRow, roleIdsByUser.get(userRow.id) ?? []),
    );

    return [users, total];
  }

  public async findOne(userId: string): Promise<Nullable<IUserView>> {
    const userRow = await this.createStaffUserBuilder().forOne(userId).getOne();

    if (!userRow) {
      return null;
    }

    const roleIds = userRow.userRoles.map(({ roleId }) => roleId);

    return UserReadRepository.toView(userRow, roleIds);
  }

  public async findRoles(roleIds: readonly string[]): Promise<IUserRoleView[]> {
    if (roleIds.length === 0) {
      return [];
    }

    const roleRows = await this.createStaffRoleBuilder().forMany(roleIds).getMany();

    return roleRows.map(({ id, name }) => ({ id, name }));
  }

  private static toView(userRow: StaffUser, roleIds: readonly string[]): IUserView {
    const { id, email, status, createdAt, updatedAt } = userRow;

    return {
      id,
      email,
      status,
      roleIds,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
  }

  private async findRoleIdsByUser(userIds: readonly string[]): Promise<Map<string, string[]>> {
    if (userIds.length === 0) {
      return new Map();
    }

    const userRoleRows = await this.createStaffUserRoleBuilder().forUsers(userIds).getMany();
    const roleIdsByUser = new Map<string, string[]>();

    for (const { userId, roleId } of userRoleRows) {
      roleIdsByUser.set(userId, [...(roleIdsByUser.get(userId) ?? []), roleId]);
    }

    return roleIdsByUser;
  }
}
