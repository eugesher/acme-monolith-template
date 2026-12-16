import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserStatusEnum } from '@acme-libs/kernel';

import { UserNotFoundException, UserStaffUserStatusModel } from '../../domain';
import { USER_DISABLE_REPOSITORY_PORT, type IUserDisableRepositoryPort } from '../../outbound';
import type { IUserDisableCommand, IUserStatusView } from '../types';

@Injectable()
export class UserDisableCase {
  constructor(
    @Inject(USER_DISABLE_REPOSITORY_PORT)
    private readonly repository: IUserDisableRepositoryPort,
    @InjectPinoLogger(UserDisableCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserDisableCommand): Promise<IUserStatusView> {
    const { userId, actorId } = command;
    const user = UserStaffUserStatusModel.create({ userId, status: UserStatusEnum.DISABLED });

    user.assertNotSelf(actorId);

    const userUpdatePayload = user.toUpdatePayload();
    const isUpdated = await this.repository.updateStatus(userUpdatePayload);

    if (!isUpdated) {
      throw new UserNotFoundException(userId);
    }

    const userLoggerPayload = user.toLoggerPayload();

    this.logger.info(userLoggerPayload, 'User disabled');

    return user.toSnapshot();
  }
}
