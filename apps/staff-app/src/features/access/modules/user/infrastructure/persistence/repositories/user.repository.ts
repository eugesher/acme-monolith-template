import { Injectable, type ClassProvider } from '@nestjs/common';
import { In } from 'typeorm';

import { MysqlErrorHelper } from '@acme-libs/database';
import type { Nullable } from '@acme-libs/toolkit';
import type { StaffUser } from '@acme-staff/common/entities';

import { UserAggregate, type IUserCandidate } from '../../../domain';
import { USER_REPOSITORY_PORT, type IUserRepositoryPort } from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserRepository extends UserPersistenceHost implements IUserRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IUserRepositoryPort> = {
    provide: USER_REPOSITORY_PORT,
    useClass: UserRepository,
  };

  public async lockOne(userId: string): Promise<Nullable<UserAggregate>> {
    const userRow = await this.createStaffUserBuilder().forLockOne(userId).getOne();

    return userRow && UserRepository.toUser(userRow);
  }

  public async insert(candidate: IUserCandidate): Promise<Nullable<UserAggregate>> {
    const { email, passwordHash, status, roleIds } = candidate;
    const userId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.staffUserRepository.insertOne({ email, passwordHash, status }),
    );

    if (userId === null) {
      return null;
    }

    await this.insertUserRoles(userId, roleIds);

    return await this.findStored(userId);
  }

  public async update(user: UserAggregate): Promise<UserAggregate> {
    const { id: userId, pendingChanges } = user;
    const { status, addedRoleIds, removedRoleIds } = pendingChanges;

    if (status !== null) {
      await this.staffUserRepository.update({ id: userId }, { status });
    }

    if (removedRoleIds.length > 0) {
      await this.staffUserRoleRepository.delete({ userId, roleId: In(removedRoleIds) });
    }

    await this.insertUserRoles(userId, addedRoleIds);

    return await this.findStored(userId);
  }

  private static toUser(userRow: StaffUser): UserAggregate {
    const { id, email, status, createdAt, updatedAt, userRoles } = userRow;

    return UserAggregate.reconstitute({
      id,
      email,
      status,
      createdAt,
      updatedAt,
      roleIds: userRoles.map(({ roleId }) => roleId),
    });
  }

  private async insertUserRoles(userId: string, roleIds: readonly string[]): Promise<void> {
    if (roleIds.length === 0) {
      return;
    }

    await this.staffUserRoleRepository.insert(roleIds.map((roleId) => ({ userId, roleId })));
  }

  private async findStored(userId: string): Promise<UserAggregate> {
    const userRow = await this.createStaffUserBuilder().forOne(userId).getOneOrFail();

    return UserRepository.toUser(userRow);
  }
}
