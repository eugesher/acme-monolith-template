import { Entity } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleNameInvalidException } from '../errors';
import type {
  IRoleCandidate,
  IRoleCandidateInit,
  IRolePendingChanges,
  IRoleReconstitute,
  IRoleSnapshot,
} from '../types';

export class RoleAggregate extends Entity {
  public static readonly NAME_MIN_LENGTH = 1;
  public static readonly NAME_MAX_LENGTH = 64;
  public static readonly DESCRIPTION_MAX_LENGTH = 255;

  private permissionCodes: readonly PermissionCodeEnum[];
  private readonly name: string;
  private readonly description: Nullable<string>;
  private readonly createdAt: Date;
  private readonly storedPermissionCodes: readonly PermissionCodeEnum[];

  public get pendingChanges(): IRolePendingChanges {
    return {
      addedCodes: this.permissionCodes.filter((code) => !this.storedPermissionCodes.includes(code)),
      removedCodes: this.storedPermissionCodes.filter(
        (code) => !this.permissionCodes.includes(code),
      ),
    };
  }

  private constructor(record: IRoleReconstitute) {
    const { id, name, description, createdAt, permissionCodes } = record;

    super(id);

    this.name = name;
    this.description = description;
    this.createdAt = createdAt;
    this.storedPermissionCodes = [...permissionCodes].sort();
    this.permissionCodes = this.storedPermissionCodes;
  }

  public static initCandidate(proposal: IRoleCandidateInit): IRoleCandidate {
    const { name, description = null, permissionCodes } = proposal;

    return {
      name: RoleAggregate.validName(name),
      description,
      permissionCodes: [...new Set(permissionCodes)],
    };
  }

  public static reconstitute(record: IRoleReconstitute): RoleAggregate {
    return new RoleAggregate(record);
  }

  public reassignPermissions(permissionCodes: readonly PermissionCodeEnum[]): boolean {
    const codes = [...new Set(permissionCodes)].sort();
    const isSame =
      codes.length === this.permissionCodes.length &&
      codes.every((code) => this.permissionCodes.includes(code));

    if (isSame) {
      return false;
    }

    this.permissionCodes = codes;

    return true;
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

  private static validName(name: string): string {
    const trimmedName = name.trim();
    const { length } = Array.from(trimmedName);

    if (length < RoleAggregate.NAME_MIN_LENGTH || length > RoleAggregate.NAME_MAX_LENGTH) {
      throw new RoleNameInvalidException(RoleAggregate.NAME_MAX_LENGTH);
    }

    return trimmedName;
  }
}
