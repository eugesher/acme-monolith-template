import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleNotFoundException } from '../../domain';
import type { IRoleIdentityPort, IRoleRepositoryPort, IRoleView } from '../../outbound';
import type { IRolePermissionsView, IRoleReassignPermissionsCommand } from '../types';

export class RoleReassignPermissionsCase {
  constructor(
    private readonly repository: IRoleRepositoryPort,
    private readonly identity: IRoleIdentityPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IRoleReassignPermissionsCommand): Promise<IRolePermissionsView> {
    const { permissionCodes } = await this.transaction.run(() => this.reassign(command));

    return { data: permissionCodes };
  }

  private static rolePermissionsOf(role: IRoleView): { code: PermissionCodeEnum }[] {
    return role.permissionCodes.map((code) => ({ code }));
  }

  private async reassign(command: IRoleReassignPermissionsCommand): Promise<IRoleView> {
    const { roleId, permissionCodes, actorId } = command;
    const role = await this.repository.lockOne(roleId);

    if (!role) {
      throw new RoleNotFoundException(roleId);
    }

    const isReassigned = role.reassignPermissions(permissionCodes);

    if (!isReassigned) {
      const unchangedRole = role.toSnapshot();

      const rolePermissions = RoleReassignPermissionsCase.rolePermissionsOf(unchangedRole);

      this.logger.info({ id: roleId, rolePermissions }, 'Role permissions reassign was a no-op');

      return unchangedRole;
    }

    const storedRole = await this.repository.update(role);

    await this.identity.assertManages({ userId: actorId });

    const reassignedRole = storedRole.toSnapshot();

    this.transaction.afterCommit(() => this.announce(reassignedRole));

    return reassignedRole;
  }

  private async announce(role: IRoleView): Promise<void> {
    const rolePermissions = RoleReassignPermissionsCase.rolePermissionsOf(role);

    this.logger.info({ id: role.id, rolePermissions }, 'Role permissions reassigned');

    await Promise.resolve();
  }
}
