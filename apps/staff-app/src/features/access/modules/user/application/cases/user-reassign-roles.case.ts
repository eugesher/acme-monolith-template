import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  UserAccessManagerRequiredException,
  UserNotFoundException,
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
    const { userId, roleIds } = command;
    const userExists = await this.repository.existsUser(userId);

    if (!userExists) {
      throw new UserNotFoundException(userId);
    }

    const userRoles = UserStaffUserReassignRolesModel.create({ userId, roleIds });
    const storedRoles = await this.repository.findMany(roleIds);

    userRoles.assertRoles(storedRoles);

    await this.transaction.run(() => this.reassign(userRoles, command));

    const userRolesLoggerPayload = userRoles.toLoggerPayload();

    this.logger.info(userRolesLoggerPayload, 'Roles reassigned');

    return userRoles.toSnapshot();
  }

  private async reassign(
    userRoles: UserStaffUserReassignRolesModel,
    command: IUserReassignRolesCommand,
  ): Promise<void> {
    const { userId, roleIds } = command;
    const userRoleInsertQueries = userRoles.getUserRoles();

    await this.access.lock();
    await this.repository.deleteUserRolesExcept({ userId, roleIds });
    await this.repository.insertUserRolesIgnore(userRoleInsertQueries);

    const isAccessManaged = await this.access.existsManager();

    if (!isAccessManaged) {
      throw new UserAccessManagerRequiredException();
    }
  }
}
