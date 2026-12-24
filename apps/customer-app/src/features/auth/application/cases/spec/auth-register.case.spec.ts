import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { AccountStatusEnum } from '@acme-core/domain/account';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { CustomerAggregate } from '../../../domain';
import { AuthRegisterCase } from '../auth-register.case';
import type { IAuthCredentialsPort, IAuthLedgerPort, IAuthRepositoryPort } from '../../../outbound';
import type { IAuthRegisterCommand } from '../../types';

describe('AuthRegisterCase', () => {
  let calls: string[];
  let command: IAuthRegisterCommand;
  let repository: jest.Mocked<IAuthRepositoryPort>;
  let credentials: jest.Mocked<IAuthCredentialsPort>;
  let ledger: jest.Mocked<IAuthLedgerPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let registerCase: AuthRegisterCase;

  beforeEach(() => {
    calls = [];
    command = { email: 'Eve@Example.com', password: 'correct-horse-battery' };
    repository = { findByEmail: jest.fn(), insert: jest.fn() };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(
        CustomerAggregate.reconstitute({
          id: '105',
          email: 'eve@example.com',
          passwordHash: 'argon-hash',
          status: AccountStatusEnum.ACTIVE,
          createdAt: new Date('2026-01-05T08:00:00.000Z'),
        }),
      );
    });
    credentials = {
      issueAccessToken: jest.fn(),
      hashPassword: jest.fn(),
      verifyPassword: jest.fn(),
    };
    credentials.hashPassword.mockImplementation(() => {
      calls.push('hashPassword');

      return Promise.resolve('argon-hash');
    });
    ledger = { appendRegistered: jest.fn() };
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    registerCase = new AuthRegisterCase(repository, credentials, ledger, transaction, logger);
  });

  describe('execute', () => {
    it('hashes the password, stores an active customer in one transaction and answers its id and email', async () => {
      const view = await registerCase.execute(command);

      expect(view).toEqual({ id: '105', email: 'eve@example.com' });
      expect(credentials.hashPassword).toHaveBeenCalledWith('correct-horse-battery');
      expect(repository.insert).toHaveBeenCalledWith({
        email: 'eve@example.com',
        passwordHash: 'argon-hash',
        status: 'active',
      });
      expect(calls).toEqual(['hashPassword', 'begin', 'insert', 'commit']);
    });

    it('records the registration in the ledger after the commit and logs it', async () => {
      await registerCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(ledger.appendRegistered).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(ledger.appendRegistered).toHaveBeenCalledWith({
        customer: {
          id: '105',
          email: 'eve@example.com',
          status: 'active',
          createdAt: '2026-01-05T08:00:00.000Z',
        },
      });
      expect(logger.info).toHaveBeenCalledWith({ id: '105' }, 'Customer registered');
    });

    it('lets a failed ledger record reject', async () => {
      ledger.appendRegistered.mockRejectedValue(new Error('redis is down'));

      await registerCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      await expect(hook()).rejects.toThrow('redis is down');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('refuses a weak password before hashing it', async () => {
      const register = registerCase.execute({ ...command, password: 'elevenchars' });

      await expect(register).rejects.toMatchObject({
        code: 'AUTH_PASSWORD_TOO_WEAK',
        message: 'Password must be at least 12 characters',
      });
      expect(credentials.hashPassword).not.toHaveBeenCalled();
    });

    it('refuses a malformed email before storing anything', async () => {
      const register = registerCase.execute({ ...command, email: 'not-an-email' });

      await expect(register).rejects.toMatchObject({ code: 'AUTH_EMAIL_INVALID' });
      expect(repository.insert).not.toHaveBeenCalled();
    });

    it('refuses a taken email with AUTH_EMAIL_TAKEN and announces nothing', async () => {
      repository.insert.mockResolvedValue(null);

      const register = registerCase.execute(command);

      await expect(register).rejects.toMatchObject({
        code: 'AUTH_EMAIL_TAKEN',
        message: 'Email is already registered',
      });
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
