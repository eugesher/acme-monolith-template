import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserStatusEnum } from '@acme-libs/kernel';

import { UserNotFoundException, UserStaffUserStatusModel } from '../../domain';
import { USER_ENABLE_REPOSITORY_PORT, type IUserEnableRepositoryPort } from '../../outbound';
import type { IUserEnableCommand, IUserStatusView } from '../types';

@Injectable()
export class UserEnableCase {
  constructor(
    @Inject(USER_ENABLE_REPOSITORY_PORT)
    private readonly repository: IUserEnableRepositoryPort,
    @InjectPinoLogger(UserEnableCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserEnableCommand): Promise<IUserStatusView> {
    const { userId } = command;
    const user = UserStaffUserStatusModel.create({ userId, status: UserStatusEnum.ACTIVE });
    const userUpdatePayload = user.toUpdatePayload();
    const isUpdated = await this.repository.updateStatus(userUpdatePayload);

    if (!isUpdated) {
      throw new UserNotFoundException(userId);
    }

    const userLoggerPayload = user.toLoggerPayload();

    this.logger.info(userLoggerPayload, 'User enabled');

    return user.toSnapshot();
  }
}
