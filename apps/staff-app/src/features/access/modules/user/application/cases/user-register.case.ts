import { PasswordValue } from '@acme-core/domain/account';
import type { ICredentialsPort } from '@acme-libs/contracts/credentials';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { UserAggregate, UserEmailTakenException, UserPasswordTooWeakException } from '../../domain';
import type { IUserReadRepositoryPort, IUserRepositoryPort, IUserView } from '../../outbound';
import type { IUserRegisterCommand } from '../types';

export class UserRegisterCase {
  constructor(
    private readonly repository: IUserRepositoryPort,
    private readonly readRepository: IUserReadRepositoryPort,
    private readonly credentials: ICredentialsPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IUserRegisterCommand): Promise<IUserView> {
    const password = PasswordValue.create(command.password);

    if (!password) {
      throw new UserPasswordTooWeakException(PasswordValue.MIN_LENGTH);
    }

    const passwordHash = await this.credentials.hashPassword(password.text);

    return await this.transaction.run(() => this.register(command, passwordHash));
  }

  private async register(command: IUserRegisterCommand, passwordHash: string): Promise<IUserView> {
    const { email, roleIds } = command;
    const roles = await this.readRepository.findRoles(roleIds);
    const knownRoleIds = roles.map((role) => role.id);
    const candidate = UserAggregate.initCandidate({ email, passwordHash, roleIds, knownRoleIds });
    const registeredUser = await this.repository.insert(candidate);

    if (!registeredUser) {
      throw new UserEmailTakenException();
    }

    const user = registeredUser.toSnapshot();

    this.transaction.afterCommit(() => this.announce(user));

    return user;
  }

  private async announce(user: IUserView): Promise<void> {
    this.logger.info({ id: user.id }, 'User registered');

    await Promise.resolve();
  }
}
