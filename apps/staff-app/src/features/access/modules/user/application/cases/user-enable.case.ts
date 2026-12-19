import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserEnableModel } from '../../domain';
import {
  USER_ENABLE_REPOSITORY_PORT,
  USER_TRANSACTION_PORT,
  type IUserEnableRepositoryPort,
  type IUserTransactionPort,
} from '../../outbound';
import { UserAccessService } from '../services/user-access.service';
import type { IUserEnableCommand, IUserView, IUserWriteView } from '../types';

@Injectable()
export class UserEnableCase {
  constructor(
    private readonly accessService: UserAccessService,
    @Inject(USER_ENABLE_REPOSITORY_PORT)
    private readonly repository: IUserEnableRepositoryPort,
    @Inject(USER_TRANSACTION_PORT)
    private readonly transaction: IUserTransactionPort,
    @InjectPinoLogger(UserEnableCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserEnableCommand): Promise<IUserView> {
    const writeResult = await this.transaction.run(() => this.enable(command));
    const { user, isChanged } = writeResult;
    const userLoggerPayload = user.toLoggerPayload();

    if (!isChanged) {
      this.logger.info(userLoggerPayload, 'User enable was a no-op');

      return user.toSnapshot();
    }

    this.logger.info(userLoggerPayload, 'User enabled');

    return user.toSnapshot();
  }

  private async enable(command: IUserEnableCommand): Promise<IUserWriteView<UserEnableModel>> {
    const { userId } = command;
    const user = await this.accessService.lock({ userId }, UserEnableModel.reconstitute);
    const isEnabled = user.enable();

    if (!isEnabled) {
      return { user, isChanged: false };
    }

    const userUpdatePayload = user.toUpdatePayload();

    await this.repository.update(userUpdatePayload);

    const updatedUser = await this.accessService.load({ userId }, UserEnableModel.reconstitute);

    return { user: updatedUser, isChanged: true };
  }
}
