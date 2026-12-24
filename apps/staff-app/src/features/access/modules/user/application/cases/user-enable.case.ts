import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { UserNotFoundException } from '../../domain';
import type { IUserRepositoryPort, IUserView } from '../../outbound';
import type { IUserEnableCommand } from '../types';

export class UserEnableCase {
  constructor(
    private readonly repository: IUserRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IUserEnableCommand): Promise<IUserView> {
    return await this.transaction.run(() => this.enable(command));
  }

  private async enable(command: IUserEnableCommand): Promise<IUserView> {
    const { userId } = command;
    const user = await this.repository.lockOne(userId);

    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const isEnabled = user.enable();

    if (!isEnabled) {
      this.logger.info({ id: userId }, 'User enable was a no-op');

      return user.toSnapshot();
    }

    const storedUser = await this.repository.update(user);

    const enabledUser = storedUser.toSnapshot();

    this.transaction.afterCommit(() => this.announce(enabledUser));

    return enabledUser;
  }

  private async announce(user: IUserView): Promise<void> {
    this.logger.info({ id: user.id }, 'User enabled');

    await Promise.resolve();
  }
}
