import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { UserNotFoundException } from '../../domain';
import type { IUserIdentityPort, IUserRepositoryPort, IUserView } from '../../outbound';
import type { IUserDisableCommand } from '../types';

export class UserDisableCase {
  constructor(
    private readonly repository: IUserRepositoryPort,
    private readonly identity: IUserIdentityPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IUserDisableCommand): Promise<IUserView> {
    return await this.transaction.run(() => this.disable(command));
  }

  private async disable(command: IUserDisableCommand): Promise<IUserView> {
    const { userId, actorId } = command;
    const user = await this.repository.lockOne(userId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const isDisabled = user.disable(actorId);

    if (!isDisabled) {
      this.logger.info({ id: userId }, 'User disable was a no-op');

      return user.toSnapshot();
    }

    const storedUser = await this.repository.update(user);

    await this.identity.assertManages({ userId: actorId });

    const disabledUser = storedUser.toSnapshot();

    this.transaction.afterCommit(() => this.announce(disabledUser));

    return disabledUser;
  }

  private async announce(user: IUserView): Promise<void> {
    this.logger.info({ id: user.id }, 'User disabled');

    await Promise.resolve();
  }
}
