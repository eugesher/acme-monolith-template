import { Entity } from '@acme-libs/domain';
import type { PermissionCodeEnum } from '@acme-libs/kernel';

import type { IRoleReconstitute, IRoleSnapshot } from '../types';

export abstract class RoleAggregate extends Entity {
  protected permissionCodes: readonly PermissionCodeEnum[];
  protected readonly name: string;

  protected constructor(record: IRoleReconstitute) {
    const { id, name, rolePermissions } = record;

    super(id);

    this.name = name;
    this.permissionCodes = rolePermissions.map((rolePermission) => rolePermission.code).sort();
  }

  public toSnapshot(): IRoleSnapshot {
    return { id: this.id, name: this.name, permissionCodes: this.permissionCodes };
  }
}
