import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  UserNotFoundException,
  UserOwnAccessLostException,
  UserStaffUserReassignRolesModel,
} from '../../domain';
import {
  USER_ACCESS_PORT,
  USER_REASSIGN_ROLES_REPOSITORY_PORT,
  USER_TRANSACTION_PORT,
  type IUserAccessPort,
  type IUserReassignRolesRepositoryPort,
  type IUserTransactionPort,
} from '../../outbound';
import type { IUserReassignRolesCommand, IUserReassignRolesView } from '../types';

@Injectable()
export class UserReassignRolesCase {
  constructor(
    @Inject(USER_REASSIGN_ROLES_REPOSITORY_PORT)
    private readonly repository: IUserReassignRolesRepositoryPort,
    @Inject(USER_ACCESS_PORT)
    private readonly access: IUserAccessPort,
    @Inject(USER_TRANSACTION_PORT)
    private readonly transaction: IUserTransactionPort,
    @InjectPinoLogger(UserReassignRolesCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserReassignRolesCommand): Promise<IUserReassignRolesView> {
    const userRoles = await this.transaction.run(() => this.reassign(command));
    const userRolesLoggerPayload = userRoles.toLoggerPayload();

    this.logger.info(userRolesLoggerPayload, 'Roles reassigned');

    return userRoles.toSnapshot();
  }

  private async reassign(
    command: IUserReassignRolesCommand,
  ): Promise<UserStaffUserReassignRolesModel> {
    const { userId, roleIds, actorId } = command;
    const lockedUser = await this.repository.lockUser(userId);

    if (!lockedUser) {
      throw new UserNotFoundException(userId);
    }

    const userRoles = UserStaffUserReassignRolesModel.create({ userId, roleIds });
    const storedRoles = await this.repository.findMany(roleIds);

    userRoles.assertRoles(storedRoles);

    const userRoleInsertQueries = userRoles.getUserRoles();

    await this.repository.deleteUserRolesExcept({ userId, roleIds });
    await this.repository.insertUserRolesIgnore(userRoleInsertQueries);

    const isActorManager = await this.access.isManager(actorId);

    if (!isActorManager) {
      throw new UserOwnAccessLostException();
    }

    return userRoles;
  }
}
