import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  RoleNotFoundException,
  RoleOwnAccessLostException,
  RoleReassignPermissionsModel,
} from '../../domain';
import {
  ROLE_IDENTITY_PORT,
  ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT,
  ROLE_TRANSACTION_PORT,
  type IRoleIdentityPort,
  type IRoleReassignPermissionsRepositoryPort,
  type IRoleTransactionPort,
} from '../../outbound';
import type {
  IRolePermissionsView,
  IRoleReassignPermissionsCommand,
  IRoleWriteView,
} from '../types';

@Injectable()
export class RoleReassignPermissionsCase {
  constructor(
    @Inject(ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT)
    private readonly repository: IRoleReassignPermissionsRepositoryPort,
    @Inject(ROLE_IDENTITY_PORT)
    private readonly identity: IRoleIdentityPort,
    @Inject(ROLE_TRANSACTION_PORT)
    private readonly transaction: IRoleTransactionPort,
    @InjectPinoLogger(RoleReassignPermissionsCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IRoleReassignPermissionsCommand): Promise<IRolePermissionsView> {
    const writeResult = await this.transaction.run(() => this.reassignPermissions(command));
    const { role, isChanged } = writeResult;
    const roleLoggerPayload = role.toLoggerPayload();
    const { permissionCodes } = role.toSnapshot();

    if (!isChanged) {
      this.logger.info(roleLoggerPayload, 'Role permissions reassign was a no-op');

      return { data: permissionCodes };
    }

    this.logger.info(roleLoggerPayload, 'Role permissions reassigned');

    return { data: permissionCodes };
  }

  private async reassignPermissions(
    command: IRoleReassignPermissionsCommand,
  ): Promise<IRoleWriteView> {
    const { roleId, permissionCodes, actorId } = command;
    const roleRecord = await this.repository.lockOne(roleId);

    if (!roleRecord) {
      throw new RoleNotFoundException(roleId);
    }

    const role = RoleReassignPermissionsModel.reconstitute(roleRecord);
    const rolePermissionChanges = role.reassignPermissions(permissionCodes);

    if (!rolePermissionChanges.isChanged) {
      return { role, isChanged: false };
    }

    await this.repository.deleteRolePermissions(rolePermissionChanges.unlink);
    await this.repository.insertRolePermissions(rolePermissionChanges.link);

    const isActorManager = await this.identity.isManager({ userId: actorId });

    if (!isActorManager) {
      throw new RoleOwnAccessLostException();
    }

    return { role, isChanged: true };
  }
}
