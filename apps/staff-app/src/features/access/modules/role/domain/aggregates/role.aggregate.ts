import { Entity } from '@acme-libs/domain';
import type { PermissionCodeEnum } from '@acme-libs/kernel';

import type { IRoleReconstitute, IRoleSnapshot } from '../types';

export abstract class RoleAggregate extends Entity {
  protected permissionCodes: readonly PermissionCodeEnum[];
  protected readonly name: string;
  protected readonly description: string | null;
  protected readonly createdAt: Date;

  protected constructor(record: IRoleReconstitute) {
    const { id, name, description, createdAt, rolePermissions } = record;

    super(id);

    this.name = name;
    this.description = description;
    this.createdAt = createdAt;
    this.permissionCodes = rolePermissions.map((rolePermission) => rolePermission.code).sort();
  }

  public toSnapshot(): IRoleSnapshot {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      permissionCodes: this.permissionCodes,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
