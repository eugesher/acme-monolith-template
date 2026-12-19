import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserOwnAccessLostException, UserReassignRolesModel } from '../../domain';
import {
  USER_IDENTITY_PORT,
  USER_REASSIGN_ROLES_REPOSITORY_PORT,
  USER_TRANSACTION_PORT,
  type IUserIdentityPort,
  type IUserReassignRolesRepositoryPort,
  type IUserTransactionPort,
} from '../../outbound';
import { UserAccessService } from '../services/user-access.service';
import type {
  IUserReassignRolesCommand,
  IUserReassignRolesWriteView,
  IUserRolesView,
} from '../types';

@Injectable()
export class UserReassignRolesCase {
  constructor(
    private readonly accessService: UserAccessService,
    @Inject(USER_REASSIGN_ROLES_REPOSITORY_PORT)
    private readonly repository: IUserReassignRolesRepositoryPort,
    @Inject(USER_IDENTITY_PORT)
    private readonly identity: IUserIdentityPort,
    @Inject(USER_TRANSACTION_PORT)
    private readonly transaction: IUserTransactionPort,
    @InjectPinoLogger(UserReassignRolesCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserReassignRolesCommand): Promise<IUserRolesView> {
    const writeResult = await this.transaction.run(() => this.reassignRoles(command));
    const { user, roles, isChanged } = writeResult;
    const userLoggerPayload = user.toLoggerPayload();

    if (!isChanged) {
      this.logger.info(userLoggerPayload, 'User roles reassign was a no-op');

      return { data: roles };
    }

    this.logger.info(userLoggerPayload, 'User roles reassigned');

    return { data: roles };
  }

  private async reassignRoles(
    command: IUserReassignRolesCommand,
  ): Promise<IUserReassignRolesWriteView> {
    const { userId, roleIds, actorId } = command;
    const user = await this.accessService.lock({ userId }, UserReassignRolesModel.reconstitute);
    const roleRecords = await this.repository.findRoles(roleIds);

    UserReassignRolesModel.assertRoles(roleIds, roleRecords);

    const userRoleChanges = user.reassignRoles(roleRecords);
    const roles = UserReassignRolesModel.toRoleSnapshots(roleRecords);

    if (!userRoleChanges.isChanged) {
      return { user, roles, isChanged: false };
    }

    await this.repository.deleteUserRoles(userRoleChanges.unlink);
    await this.repository.insertUserRoles(userRoleChanges.link);

    const isActorManager = await this.identity.isManager({ userId: actorId });

    if (!isActorManager) {
      throw new UserOwnAccessLostException();
    }

    return { user, roles, isChanged: true };
  }
}
