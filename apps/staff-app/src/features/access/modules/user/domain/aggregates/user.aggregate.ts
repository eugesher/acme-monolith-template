import { Entity } from '@acme-libs/domain';
import type { UserStatusEnum } from '@acme-libs/kernel';

import type {
  IUserLoggerPayload,
  IUserReconstitute,
  IUserSnapshot,
  IUserUpdatePayload,
} from '../types';

export abstract class UserAggregate extends Entity {
  protected status: UserStatusEnum;
  protected roleIds: readonly string[];
  protected readonly email: string;
  protected readonly createdAt: Date;
  protected readonly updatedAt: Date;

  protected constructor(record: IUserReconstitute) {
    const { id, email, status, createdAt, updatedAt, userRoles } = record;

    super(id);

    this.email = email;
    this.status = status;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.roleIds = userRoles.map((userRole) => userRole.roleId);
  }

  public toUpdatePayload(): IUserUpdatePayload {
    return { id: this.id, status: this.status };
  }

  public toLoggerPayload(): IUserLoggerPayload {
    return { id: this.id };
  }

  public toSnapshot(): IUserSnapshot {
    return {
      id: this.id,
      email: this.email,
      status: this.status,
      roleIds: this.roleIds,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
