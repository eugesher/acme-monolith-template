import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { UserDisableModel, UserOwnAccessLostException } from '../../domain';
import {
  USER_DISABLE_REPOSITORY_PORT,
  USER_IDENTITY_PORT,
  USER_TRANSACTION_PORT,
  type IUserDisableRepositoryPort,
  type IUserIdentityPort,
  type IUserTransactionPort,
} from '../../outbound';
import { UserAccessService } from '../services/user-access.service';
import type { IUserDisableCommand, IUserView, IUserWriteView } from '../types';

@Injectable()
export class UserDisableCase {
  constructor(
    private readonly accessService: UserAccessService,
    @Inject(USER_DISABLE_REPOSITORY_PORT)
    private readonly repository: IUserDisableRepositoryPort,
    @Inject(USER_IDENTITY_PORT)
    private readonly identity: IUserIdentityPort,
    @Inject(USER_TRANSACTION_PORT)
    private readonly transaction: IUserTransactionPort,
    @InjectPinoLogger(UserDisableCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IUserDisableCommand): Promise<IUserView> {
    const { userId, actorId } = command;

    UserDisableModel.assertNotSelf(userId, actorId);

    const writeResult = await this.transaction.run(() => this.disable(command));
    const { user, isChanged } = writeResult;
    const userLoggerPayload = user.toLoggerPayload();

    if (!isChanged) {
      this.logger.info(userLoggerPayload, 'User disable was a no-op');

      return user.toSnapshot();
    }

    this.logger.info(userLoggerPayload, 'User disabled');

    return user.toSnapshot();
  }

  private async disable(command: IUserDisableCommand): Promise<IUserWriteView<UserDisableModel>> {
    const { userId, actorId } = command;
    const user = await this.accessService.lock({ userId }, UserDisableModel.reconstitute);
    const isDisabled = user.disable();

    if (!isDisabled) {
      return { user, isChanged: false };
    }

    const userUpdatePayload = user.toUpdatePayload();

    await this.repository.update(userUpdatePayload);

    const isActorManager = await this.identity.isManager({ userId: actorId });

    if (!isActorManager) {
      throw new UserOwnAccessLostException();
    }

    const updatedUser = await this.accessService.load({ userId }, UserDisableModel.reconstitute);

    return { user: updatedUser, isChanged: true };
  }
}
