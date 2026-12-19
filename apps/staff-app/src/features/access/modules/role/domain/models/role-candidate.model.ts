import type { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleNameInvalidException } from '../errors';
import type {
  IRoleCandidateCreate,
  IRoleCandidateInsertPayload,
  IRoleCandidateRolePermission,
} from '../types';

export class RoleCandidateModel {
  private static readonly NAME_MAX_LENGTH = 64;

  private constructor(
    private readonly name: string,
    private readonly description: string | null,
    private readonly permissionCodes: readonly PermissionCodeEnum[],
  ) {}

  public static create(proposal: IRoleCandidateCreate): RoleCandidateModel {
    const { name, description = null, permissionCodes } = proposal;
    const validName = RoleCandidateModel.validName(name);
    const distinctPermissionCodes = [...new Set(permissionCodes)];

    return new RoleCandidateModel(validName, description, distinctPermissionCodes);
  }

  public toInsertPayload(): IRoleCandidateInsertPayload {
    return { name: this.name, description: this.description };
  }

  public createRolePermissions(roleId: string): IRoleCandidateRolePermission[] {
    return this.permissionCodes.map((code) => ({ roleId, code }));
  }

  private static validName(name: string): string {
    const trimmedName = name.trim();

    if (trimmedName.length === 0 || trimmedName.length > RoleCandidateModel.NAME_MAX_LENGTH) {
      throw new RoleNameInvalidException(RoleCandidateModel.NAME_MAX_LENGTH);
    }

    return trimmedName;
  }
}
