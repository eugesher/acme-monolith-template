import { Entity } from '@acme-libs/domain';
import { AccountStatusEnum, EmailValue } from '@acme-core/domain/account';

import {
  UserEmailInvalidException,
  UserRoleNotFoundException,
  UserSelfDisableException,
} from '../errors';
import type {
  IUserCandidate,
  IUserCandidateInit,
  IUserPendingChanges,
  IUserReconstitute,
  IUserRoleAssignment,
  IUserSnapshot,
} from '../types';

export class UserAggregate extends Entity {
  private status: AccountStatusEnum;
  private roleIds: readonly string[];
  private readonly email: EmailValue;
  private readonly createdAt: Date;
  private readonly updatedAt: Date;
  private readonly storedStatus: AccountStatusEnum;
  private readonly storedRoleIds: readonly string[];

  public get isActive(): boolean {
    return this.status === AccountStatusEnum.ACTIVE;
  }

  public get pendingChanges(): IUserPendingChanges {
    return {
      status: this.status === this.storedStatus ? null : this.status,
      addedRoleIds: this.roleIds.filter((roleId) => !this.storedRoleIds.includes(roleId)),
      removedRoleIds: this.storedRoleIds.filter((roleId) => !this.roleIds.includes(roleId)),
    };
  }

  private constructor(record: IUserReconstitute) {
    const { id, email, status, createdAt, updatedAt, roleIds } = record;
    const row = `User ${id}`;

    super(id);

    this.email = UserAggregate.stored(row, 'email', EmailValue.create(email));
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.storedStatus = UserAggregate.storedOneOf(row, 'status', AccountStatusEnum, status);
    this.status = this.storedStatus;
    this.storedRoleIds = roleIds;
    this.roleIds = this.storedRoleIds;
  }

  public static initCandidate(proposal: IUserCandidateInit): IUserCandidate {
    const { email, passwordHash } = proposal;

    return {
      email: UserAggregate.validEmail(email).address,
      passwordHash,
      status: AccountStatusEnum.ACTIVE,
      roleIds: UserAggregate.validRoleIds(proposal),
    };
  }

  public static reconstitute(record: IUserReconstitute): UserAggregate {
    return new UserAggregate(record);
  }

  public disable(actorId: string): boolean {
    if (this.id === actorId) {
      throw new UserSelfDisableException();
    }

    if (!this.isActive) {
      return false;
    }

    this.status = AccountStatusEnum.DISABLED;

    return true;
  }

  public enable(): boolean {
    if (this.isActive) {
      return false;
    }

    this.status = AccountStatusEnum.ACTIVE;

    return true;
  }

  public reassignRoles(assignment: IUserRoleAssignment): boolean {
    const roleIds = UserAggregate.validRoleIds(assignment);
    const isSame =
      roleIds.length === this.roleIds.length &&
      roleIds.every((roleId) => this.roleIds.includes(roleId));

    if (isSame) {
      return false;
    }

    this.roleIds = roleIds;

    return true;
  }

  public toSnapshot(): IUserSnapshot {
    return {
      id: this.id,
      email: this.email.address,
      status: this.status,
      roleIds: this.roleIds,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  private static validEmail(email: string): EmailValue {
    const validEmail = EmailValue.create(email);

    if (!validEmail) {
      throw new UserEmailInvalidException();
    }

    return validEmail;
  }

  private static validRoleIds(assignment: IUserRoleAssignment): readonly string[] {
    const roleIds = [...new Set(assignment.roleIds)];
    const missingRoleIds = roleIds.filter((roleId) => !assignment.knownRoleIds.includes(roleId));

    if (missingRoleIds.length > 0) {
      throw new UserRoleNotFoundException(missingRoleIds);
    }

    return roleIds;
  }
}
