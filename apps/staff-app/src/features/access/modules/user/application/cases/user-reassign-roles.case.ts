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
import type { IUserReassignRolesCommand, IUserView, IUserWriteView } from '../types';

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

  public async execute(command: IUserReassignRolesCommand): Promise<IUserView> {
    const writeResult = await this.transaction.run(() => this.reassignRoles(command));
    const { user, isChanged } = writeResult;
    const userLoggerPayload = user.toLoggerPayload();

    if (!isChanged) {
      this.logger.info(userLoggerPayload, 'User roles reassign was a no-op');

      return user.toSnapshot();
    }

    this.logger.info(userLoggerPayload, 'User roles reassigned');

    return user.toSnapshot();
  }

  private async reassignRoles(
    command: IUserReassignRolesCommand,
  ): Promise<IUserWriteView<UserReassignRolesModel>> {
    const { userId, roleIds, actorId } = command;
    const user = await this.accessService.lock({ userId }, UserReassignRolesModel.reconstitute);
    const roles = await this.repository.findRoles(roleIds);

    UserReassignRolesModel.assertRoles(roleIds, roles);

    const userRoleChanges = user.reassignRoles(roles);

    if (!userRoleChanges.isChanged) {
      return { user, isChanged: false };
    }

    await this.repository.deleteUserRoles(userRoleChanges.unlink);
    await this.repository.insertUserRoles(userRoleChanges.link);

    const isActorManager = await this.identity.isManager({ userId: actorId });

    if (!isActorManager) {
      throw new UserOwnAccessLostException();
    }

    return { user, isChanged: true };
  }
}
