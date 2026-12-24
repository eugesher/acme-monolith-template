import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { AuthLoginCase } from '../auth-login.case';
import type {
  IAuthCredentialsPort,
  IAuthIdentityPort,
  IAuthReadRepositoryPort,
} from '../../../outbound';

describe('AuthLoginCase', () => {
  let readRepository: jest.Mocked<IAuthReadRepositoryPort>;
  let credentials: jest.Mocked<IAuthCredentialsPort>;
  let identity: jest.Mocked<IAuthIdentityPort>;
  let logger: PinoLoggerMock;
  let loginCase: AuthLoginCase;

  beforeEach(() => {
    readRepository = { findCredentials: jest.fn() };
    readRepository.findCredentials.mockResolvedValue({ id: 'user-1', passwordHash: 'hash' });
    credentials = { issueAccessToken: jest.fn(), verifyPassword: jest.fn() };
    credentials.issueAccessToken.mockResolvedValue('access-token');
    credentials.verifyPassword.mockResolvedValue(true);
    identity = { findIdentity: jest.fn() };
    identity.findIdentity.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      roles: [{ id: '2', name: 'editor' }],
    });
    logger = makePinoLoggerMock();
    loginCase = new AuthLoginCase(readRepository, credentials, identity, logger);
  });

  describe('execute', () => {
    it('answers the access token of the right password', async () => {
      const view = await loginCase.execute({
        email: ' Editor@Example.com ',
        password: 'correct-horse',
      });

      expect(view).toEqual({ accessToken: 'access-token' });
      expect(readRepository.findCredentials).toHaveBeenCalledWith('editor@example.com');
      expect(credentials.verifyPassword).toHaveBeenCalledWith({
        passwordHash: 'hash',
        password: 'correct-horse',
      });
      expect(identity.findIdentity).toHaveBeenCalledWith({ userId: 'user-1' });
      expect(credentials.issueAccessToken).toHaveBeenCalledWith('user-1');
      expect(logger.info).toHaveBeenCalledWith({ id: 'user-1' }, 'User logged in');
    });

    it('refuses an unknown email after the same password check and as a wrong password', async () => {
      readRepository.findCredentials.mockResolvedValue(null);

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
      expect(readRepository.findCredentials).not.toHaveBeenCalled();
      expect(credentials.verifyPassword).toHaveBeenCalledWith({
        passwordHash: null,
        password: 'correct-horse',
      });
      expect(logger.warn).toHaveBeenCalledWith('Login failed: unknown email');
    });

    it('refuses a wrong password without asking whether the user is active', async () => {
      credentials.verifyPassword.mockResolvedValue(false);

      const login = loginCase.execute({ email: 'editor@example.com', password: 'wrong-horse' });

      await expect(login).rejects.toMatchObject({ code: 'AUTH_INVALID_CREDENTIALS' });
      expect(identity.findIdentity).not.toHaveBeenCalled();
      expect(credentials.issueAccessToken).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        { userId: 'user-1' },
        'Login failed: wrong password',
      );
    });

    it('refuses a disabled user with its id after checking the password', async () => {
      identity.findIdentity.mockResolvedValue(null);

      const login = loginCase.execute({ email: 'editor@example.com', password: 'correct-horse' });

      await expect(login).rejects.toMatchObject({
        code: 'AUTH_USER_DISABLED',
        message: 'User user-1 is disabled',
      });
      expect(credentials.verifyPassword).toHaveBeenCalled();
      expect(credentials.issueAccessToken).not.toHaveBeenCalled();
    });
  });
});
