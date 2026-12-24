import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { AccountStatusEnum } from '@acme-core/domain/account';

import { CustomerAggregate, type ICustomerReconstitute } from '../../../domain';
import { AuthLoginCase } from '../auth-login.case';
import type { IAuthCredentialsPort, IAuthRepositoryPort } from '../../../outbound';

describe('AuthLoginCase', () => {
  let record: ICustomerReconstitute;
  let repository: jest.Mocked<IAuthRepositoryPort>;
  let credentials: jest.Mocked<IAuthCredentialsPort>;
  let logger: PinoLoggerMock;
  let loginCase: AuthLoginCase;

  beforeEach(() => {
    record = {
      id: 'customer-1',
      email: 'ann@example.com',
      passwordHash: 'hash',
      status: AccountStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    repository = { findByEmail: jest.fn(), insert: jest.fn() };
    repository.findByEmail.mockResolvedValue(CustomerAggregate.reconstitute(record));
    credentials = {
      issueAccessToken: jest.fn(),
      hashPassword: jest.fn(),
      verifyPassword: jest.fn(),
    };
    credentials.issueAccessToken.mockResolvedValue('access-token');
    credentials.verifyPassword.mockResolvedValue(true);
    logger = makePinoLoggerMock();
    loginCase = new AuthLoginCase(repository, credentials, logger);
  });

  describe('execute', () => {
    it('issues an access token for the right password', async () => {
      const view = await loginCase.execute({
        email: ' Ann@Example.com ',
        password: 'correct-horse',
      });

      expect(view).toEqual({ accessToken: 'access-token' });
      expect(repository.findByEmail).toHaveBeenCalledWith('ann@example.com');
      expect(credentials.verifyPassword).toHaveBeenCalledWith({
        passwordHash: 'hash',
        password: 'correct-horse',
      });
      expect(credentials.issueAccessToken).toHaveBeenCalledWith('customer-1');
      expect(logger.info).toHaveBeenCalledWith({ id: 'customer-1' }, 'Customer logged in');
    });

    it('refuses an unknown email after the same password check and with the same error as a wrong password', async () => {
      repository.findByEmail.mockResolvedValue(null);

      const login = loginCase.execute({ email: 'ghost@example.com', password: 'correct-horse' });

      await expect(login).rejects.toMatchObject({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: 'Invalid credentials',
      });
      expect(credentials.verifyPassword).toHaveBeenCalledWith({
        passwordHash: null,
        password: 'correct-horse',
      });
      expect(logger.warn).toHaveBeenCalledWith('Login failed: unknown email');
    });

    it('refuses a malformed email like an unknown one, without looking for it', async () => {
      const login = loginCase.execute({ email: 'not-an-email', password: 'correct-horse' });

      await expect(login).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
      expect(repository.findByEmail).not.toHaveBeenCalled();
      expect(credentials.verifyPassword).toHaveBeenCalledWith({
        passwordHash: null,
        password: 'correct-horse',
      });
      expect(logger.warn).toHaveBeenCalledWith('Login failed: unknown email');
    });

    it('refuses a wrong password', async () => {
      credentials.verifyPassword.mockResolvedValue(false);

      const login = loginCase.execute({ email: 'ann@example.com', password: 'wrong-horse' });

      await expect(login).rejects.toMatchObject({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: 'Invalid credentials',
      });
      expect(credentials.issueAccessToken).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        { customerId: 'customer-1' },
        'Login failed: wrong password',
      );
    });

    it('refuses a disabled customer only after the right password', async () => {
      repository.findByEmail.mockResolvedValue(
        CustomerAggregate.reconstitute({ ...record, status: AccountStatusEnum.DISABLED }),
      );

      const login = loginCase.execute({ email: 'ann@example.com', password: 'correct-horse' });

      await expect(login).rejects.toMatchObject({
        code: 'AUTH_USER_DISABLED',
        message: 'Customer customer-1 is disabled',
      });
      expect(credentials.verifyPassword).toHaveBeenCalled();
      expect(credentials.issueAccessToken).not.toHaveBeenCalled();
    });

    it('answers a wrong password of a disabled customer as a wrong password', async () => {
      repository.findByEmail.mockResolvedValue(
        CustomerAggregate.reconstitute({ ...record, status: AccountStatusEnum.DISABLED }),
      );
      credentials.verifyPassword.mockResolvedValue(false);

      const login = loginCase.execute({ email: 'ann@example.com', password: 'wrong-horse' });

      await expect(login).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
    });
  });
});
