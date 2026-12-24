import { EmailValue } from '@acme-core/domain/account';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { AuthInvalidCredentialsException, AuthUserDisabledException } from '../../domain';
import type { IAuthCredentialsPort, IAuthRepositoryPort } from '../../outbound';
import type { IAuthLoginCommand, IAuthLoginView } from '../types';

export class AuthLoginCase {
  constructor(
    private readonly repository: IAuthRepositoryPort,
    private readonly credentials: IAuthCredentialsPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IAuthLoginCommand): Promise<IAuthLoginView> {
    const { email, password } = command;
    const customerEmail = EmailValue.create(email);
    const customer = customerEmail && (await this.repository.findByEmail(customerEmail.address));
    const passwordHash = customer?.passwordHash ?? null;
    const isPasswordValid = await this.credentials.verifyPassword({ passwordHash, password });

    if (!customer) {
      this.logger.warn('Login failed: unknown email');

      throw new AuthInvalidCredentialsException();
    }

    const { id: customerId, isActive } = customer;

    if (!isPasswordValid) {
      this.logger.warn({ customerId }, 'Login failed: wrong password');

      throw new AuthInvalidCredentialsException();
    }

    if (!isActive) {
      throw new AuthUserDisabledException(customerId);
    }

    const accessToken = await this.credentials.issueAccessToken(customerId);

    this.logger.info({ id: customerId }, 'Customer logged in');

    return { accessToken };
  }
}
