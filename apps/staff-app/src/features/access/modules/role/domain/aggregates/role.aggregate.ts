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
    const row = `Role ${id}`;

    super(id);

    this.name = RoleAggregate.stored(row, 'name', RoleAggregate.nameOf(name));
    this.description =
      description &&
      RoleAggregate.stored(row, 'description', RoleAggregate.descriptionOf(description));
    this.createdAt = createdAt;
    this.storedPermissionCodes = [...permissionCodes].sort();
    this.permissionCodes = this.storedPermissionCodes;
  }

  public static initCandidate(proposal: IRoleCandidateInit): IRoleCandidate {
    const { name, description = null, permissionCodes } = proposal;

    return {
      name: RoleAggregate.validName(name),
      description: description && RoleAggregate.validDescription(description),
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

  private static nameOf(raw: string): Nullable<string> {
    const name = raw.trim();
    const { length } = Array.from(name);

    return length >= RoleAggregate.NAME_MIN_LENGTH && length <= RoleAggregate.NAME_MAX_LENGTH
      ? name
      : null;
  }

  private static validName(raw: string): string {
    const name = RoleAggregate.nameOf(raw);

    if (name === null) {
      throw new RoleNameInvalidException(RoleAggregate.NAME_MAX_LENGTH);
    }

    return name;
  }

  private static descriptionOf(raw: string): Nullable<string> {
    return Array.from(raw).length <= RoleAggregate.DESCRIPTION_MAX_LENGTH ? raw : null;
  }

  private static validDescription(raw: string): string {
    const description = RoleAggregate.descriptionOf(raw);

    if (description === null) {
      throw new Error(
        `Role.description must be at most ${RoleAggregate.DESCRIPTION_MAX_LENGTH} characters`,
      );
    }

    return description;
  }
}
