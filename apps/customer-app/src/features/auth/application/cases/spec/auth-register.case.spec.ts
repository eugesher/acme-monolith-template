import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import {
  AuthRegisterInsertOutcomeEnum,
  type IAuthCredentialsPort,
  type IAuthLedgerPort,
  type IAuthRegisterRepositoryPort,
  type IAuthTransactionPort,
} from '../../../outbound';
import { AuthRegisterCase } from '../auth-register.case';

describe('AuthRegisterCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IAuthRegisterRepositoryPort>;
  let credentials: jest.Mocked<IAuthCredentialsPort>;
  let ledger: jest.Mocked<IAuthLedgerPort>;
  let transaction: jest.Mocked<IAuthTransactionPort>;
  let logger: PinoLoggerMock;
  let registerCase: AuthRegisterCase;

  beforeEach(() => {
    calls = [];
    repository = { insert: jest.fn(), findInserted: jest.fn() };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve({ outcome: AuthRegisterInsertOutcomeEnum.INSERTED, id: '105' });
    });
    repository.findInserted.mockImplementation(() => {
      calls.push('findInserted');

      return Promise.resolve({
        id: '105',
        email: 'eve@example.com',
        createdAt: new Date('2026-01-05T08:00:00.000Z'),
      });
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
    ledger.appendRegistered.mockImplementation(() => {
      calls.push('appendRegistered');

      return Promise.resolve();
    });
    transaction = { run: jest.fn() };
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
    it('hashes the password and stores an active customer in one transaction', async () => {
      const view = await registerCase.execute({
        email: 'Eve@Example.com',
        password: 'correct-horse-battery',
      });

      expect(view).toEqual({ id: '105', email: 'eve@example.com' });
      expect(credentials.hashPassword).toHaveBeenCalledWith('correct-horse-battery');
      expect(repository.insert).toHaveBeenCalledWith({
        email: 'eve@example.com',
        passwordHash: 'argon-hash',
        status: 'active',
      });
      expect(repository.findInserted).toHaveBeenCalledWith('105');
      expect(calls).toEqual([
        'hashPassword',
        'begin',
        'insert',
        'findInserted',
        'commit',
        'appendRegistered',
      ]);
      expect(logger.info).toHaveBeenCalledWith({ id: '105' }, 'Customer registered');
    });

    it('rejects a weak password before hashing it', async () => {
      const register = registerCase.execute({ email: 'eve@example.com', password: 'short' });

      await expect(register).rejects.toMatchObject({
        code: 'AUTH_PASSWORD_TOO_WEAK',
      });
      expect(credentials.hashPassword).not.toHaveBeenCalled();
    });

    it('rejects a malformed email before storing anything', async () => {
      const register = registerCase.execute({
        email: 'not-an-email',
        password: 'correct-horse-battery',
      });

      await expect(register).rejects.toMatchObject({
        code: 'AUTH_EMAIL_INVALID',
      });
      expect(repository.insert).not.toHaveBeenCalled();
    });

    it('refuses a duplicate email of the repository as taken without logging a sign-up', async () => {
      repository.insert.mockResolvedValue({
        outcome: AuthRegisterInsertOutcomeEnum.DUPLICATE,
      });

      const register = registerCase.execute({
        email: 'ann@example.com',
        password: 'correct-horse-battery',
      });

      await expect(register).rejects.toMatchObject({
        code: 'AUTH_EMAIL_TAKEN',
        message: 'Email is already registered',
      });
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('records the registered customer in the ledger', async () => {
      await registerCase.execute({ email: 'Eve@Example.com', password: 'correct-horse-battery' });

      expect(ledger.appendRegistered).toHaveBeenCalledWith({
        subjectId: '105',
        actorId: '105',
        occurredAt: '2026-01-05T08:00:00.000Z',
      });
    });

    it('lets a failed ledger record reject', async () => {
      ledger.appendRegistered.mockRejectedValue(new Error('redis is down'));

      const register = registerCase.execute({
        email: 'eve@example.com',
        password: 'correct-horse-battery',
      });

      await expect(register).rejects.toThrow('redis is down');
    });

    it('records nothing when the customer is refused', async () => {
      repository.insert.mockRejectedValue(new Error('Email eve@example.com is already registered'));

      const execution = registerCase.execute({
        email: 'eve@example.com',
        password: 'correct-horse-battery',
      });

      await expect(execution).rejects.toThrow('Email eve@example.com is already registered');
      expect(ledger.appendRegistered).not.toHaveBeenCalled();
    });
  });
});
