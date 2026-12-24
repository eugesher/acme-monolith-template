import { EmailValue } from '@acme-core/domain/account';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { AuthInvalidCredentialsException, AuthUserDisabledException } from '../../domain';
import type {
  IAuthCredentialsPort,
  IAuthIdentityPort,
  IAuthReadRepositoryPort,
} from '../../outbound';
import type { IAuthLoginCommand, IAuthLoginView } from '../types';

export class AuthLoginCase {
  constructor(
    private readonly readRepository: IAuthReadRepositoryPort,
    private readonly credentials: IAuthCredentialsPort,
    private readonly identity: IAuthIdentityPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IAuthLoginCommand): Promise<IAuthLoginView> {
    const { email, password } = command;
    const userEmail = EmailValue.create(email);
    const user = userEmail && (await this.readRepository.findCredentials(userEmail.address));
    const passwordHash = user?.passwordHash ?? null;
    const isPasswordValid = await this.credentials.verifyPassword({ passwordHash, password });

    if (!user) {
      this.logger.warn('Login failed: unknown email');

      throw new AuthInvalidCredentialsException();
    }

    const { id: userId } = user;

    if (!isPasswordValid) {
      this.logger.warn({ userId }, 'Login failed: wrong password');

      throw new AuthInvalidCredentialsException();
    }

    const identity = await this.identity.findIdentity({ userId });

    if (!identity) {
      throw new AuthUserDisabledException(userId);
    }

    const accessToken = await this.credentials.issueAccessToken(userId);

    this.logger.info({ id: userId }, 'User logged in');

    return { accessToken };
  }
}
