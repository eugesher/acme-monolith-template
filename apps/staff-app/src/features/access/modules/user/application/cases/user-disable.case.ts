import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserStatusEnum } from '@acme-libs/kernel';

import {
  UserNotFoundException,
  UserOwnAccessLostException,
  UserStaffUserStatusModel,
} from '../../domain';
import {
  USER_ACCESS_PORT,
  USER_DISABLE_REPOSITORY_PORT,
  USER_TRANSACTION_PORT,
  type IUserAccessPort,
  type IUserDisableRepositoryPort,
  type IUserTransactionPort,
} from '../../outbound';
import type { IUserDisableCommand, IUserStatusView } from '../types';

@Injectable()
export class UserDisableCase {
  constructor(
    @Inject(USER_DISABLE_REPOSITORY_PORT)
    private readonly repository: IUserDisableRepositoryPort,
    @Inject(USER_ACCESS_PORT)
    private readonly access: IUserAccessPort,
    @Inject(USER_TRANSACTION_PORT)
    private readonly transaction: IUserTransactionPort,
    @InjectPinoLogger(UserDisableCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserDisableCommand): Promise<IUserStatusView> {
    const { userId, actorId } = command;
    const user = UserStaffUserStatusModel.create({ userId, status: UserStatusEnum.DISABLED });

    user.assertNotSelf(actorId);

    await this.transaction.run(() => this.disable(user, command));

    const userLoggerPayload = user.toLoggerPayload();

    this.logger.info(userLoggerPayload, 'User disabled');

    return user.toSnapshot();
  }

  private async disable(
    user: UserStaffUserStatusModel,
    command: IUserDisableCommand,
  ): Promise<void> {
    const { userId, actorId } = command;
    const userUpdatePayload = user.toUpdatePayload();
    const isUpdated = await this.repository.updateStatus(userUpdatePayload);

    if (!isUpdated) {
      throw new UserNotFoundException(userId);
    }

    const isActorManager = await this.access.isManager(actorId);

    if (!isActorManager) {
      throw new UserOwnAccessLostException();
    }
  }
}
