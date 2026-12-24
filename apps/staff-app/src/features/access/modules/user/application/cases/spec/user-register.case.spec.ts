import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { AccountStatusEnum } from '@acme-core/domain/account';
import type { ICredentialsPort } from '@acme-libs/contracts/credentials';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { UserAggregate } from '../../../domain';
import { UserRegisterCase } from '../user-register.case';
import type { IUserReadRepositoryPort, IUserRepositoryPort } from '../../../outbound';
import type { IUserRegisterCommand } from '../../types';

describe('UserRegisterCase', () => {
  let calls: string[];
  let command: IUserRegisterCommand;
  let repository: jest.Mocked<IUserRepositoryPort>;
  let readRepository: jest.Mocked<IUserReadRepositoryPort>;
  let credentials: jest.Mocked<ICredentialsPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let registerCase: UserRegisterCase;

  beforeEach(() => {
    calls = [];
    command = {
      email: ' Editor@Example.com ',
      password: 'correct-horse-battery',
      roleIds: ['2', '3'],
    };
    repository = { lockOne: jest.fn(), insert: jest.fn(), update: jest.fn() };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve(
        UserAggregate.reconstitute({
          id: '4',
          email: 'editor@example.com',
          status: AccountStatusEnum.ACTIVE,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
          roleIds: ['2', '3'],
        }),
      );
    });
    readRepository = { list: jest.fn(), findOne: jest.fn(), findRoles: jest.fn() };
    readRepository.findRoles.mockImplementation(() => {
      calls.push('findRoles');

      return Promise.resolve([
        { id: '2', name: 'editor' },
        { id: '3', name: 'viewer' },
      ]);
    });
    credentials = {
      signAccessToken: jest.fn(),
      verifyAccessToken: jest.fn(),
      hashPassword: jest.fn(),
      verifyPassword: jest.fn(),
    };
    credentials.hashPassword.mockImplementation(() => {
      calls.push('hashPassword');

      return Promise.resolve('argon-hash');
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    registerCase = new UserRegisterCase(
      repository,
      readRepository,
      credentials,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('hashes the password before the transaction, stores the user with their roles and answers it as stored', async () => {
      const view = await registerCase.execute(command);

      expect(view).toEqual({
        id: '4',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2', '3'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(credentials.hashPassword).toHaveBeenCalledWith('correct-horse-battery');
      expect(repository.insert).toHaveBeenCalledWith({
        email: 'editor@example.com',
        passwordHash: 'argon-hash',
        status: 'active',
        roleIds: ['2', '3'],
      });
      expect(calls).toEqual(['hashPassword', 'begin', 'findRoles', 'insert', 'commit']);
    });

    it('logs the registration after the commit', async () => {
      await registerCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '4' }, 'User registered');
    });

    it('refuses a weak password before hashing it', async () => {
      const register = registerCase.execute({ ...command, password: 'elevenchars' });

      await expect(register).rejects.toMatchObject({ code: 'USER_PASSWORD_TOO_WEAK' });
      expect(credentials.hashPassword).not.toHaveBeenCalled();
    });

    it('refuses a role that does not exist with USER_ROLE_NOT_FOUND before it looks at the email', async () => {
      readRepository.findRoles.mockResolvedValue([{ id: '2', name: 'editor' }]);
      repository.insert.mockResolvedValue(null);

      await expect(registerCase.execute(command)).rejects.toMatchObject({
        code: 'USER_ROLE_NOT_FOUND',
        details: { missingRoleIds: ['3'] },
      });
      expect(repository.insert).not.toHaveBeenCalled();
    });

    it('refuses a taken email with USER_EMAIL_TAKEN and announces nothing', async () => {
      repository.insert.mockResolvedValue(null);

      await expect(registerCase.execute(command)).rejects.toMatchObject({
        code: 'USER_EMAIL_TAKEN',
      });
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
