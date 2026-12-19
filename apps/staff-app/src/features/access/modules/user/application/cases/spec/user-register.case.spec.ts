import { UserStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import {
  UserRegisterInsertOutcomeEnum,
  type IUserCredentialsPort,
  type IUserRegisterRepositoryPort,
  type IUserTransactionPort,
} from '../../../outbound';
import { UserRegisterCase } from '../user-register.case';

describe('UserRegisterCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IUserRegisterRepositoryPort>;
  let credentials: jest.Mocked<IUserCredentialsPort>;
  let transaction: jest.Mocked<IUserTransactionPort>;
  let logger: PinoLoggerMock;
  let registerCase: UserRegisterCase;

  beforeEach(() => {
    calls = [];
    repository = {
      insert: jest.fn(),
      findRoles: jest.fn(),
      insertUserRoles: jest.fn(),
      findInserted: jest.fn(),
    };
    repository.insert.mockImplementation(() => {
      calls.push('insert');

      return Promise.resolve({ outcome: UserRegisterInsertOutcomeEnum.INSERTED, id: '5' });
    });
    repository.findRoles.mockImplementation(() => {
      calls.push('findRoles');

      return Promise.resolve([{ id: '2', name: 'editor' }]);
    });
    repository.insertUserRoles.mockImplementation(() => {
      calls.push('insertUserRoles');

      return Promise.resolve();
    });
    repository.findInserted.mockImplementation(() => {
      calls.push('findInserted');

      return Promise.resolve({
        id: '5',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        userRoles: [{ roleId: '2' }],
      });
    });
    credentials = { hashPassword: jest.fn() };
    credentials.hashPassword.mockImplementation(() => {
      calls.push('hashPassword');

      return Promise.resolve('argon-hash');
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    registerCase = new UserRegisterCase(repository, credentials, transaction, logger);
  });

  describe('execute', () => {
    it('hashes the password and stores the user with its roles in one transaction', async () => {
      const view = await registerCase.execute({
        email: 'Editor@Example.com',
        password: 'correct-horse-battery',
        roleIds: ['2', '2'],
      });

      expect(view).toEqual({
        id: '5',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
      expect(credentials.hashPassword).toHaveBeenCalledWith('correct-horse-battery');
      expect(repository.insert).toHaveBeenCalledWith({
        email: 'editor@example.com',
        passwordHash: 'argon-hash',
        status: 'active',
      });
      expect(repository.findRoles).toHaveBeenCalledWith(['2']);
      expect(repository.insertUserRoles).toHaveBeenCalledWith([{ userId: '5', roleId: '2' }]);
      expect(repository.findInserted).toHaveBeenCalledWith('5');
      expect(calls).toEqual([
        'hashPassword',
        'begin',
        'insert',
        'findRoles',
        'insertUserRoles',
        'findInserted',
        'commit',
      ]);
      expect(logger.info).toHaveBeenCalledWith({ id: '5' }, 'User registered');
    });

    it('refuses roles that are not stored and rolls the transaction back', async () => {
      const register = registerCase.execute({
        email: 'editor@example.com',
        password: 'correct-horse-battery',
        roleIds: ['2', '98', '99'],
      });

      await expect(register).rejects.toMatchObject({
        code: 'USER_ROLE_NOT_FOUND',
        message: 'Some of the roles do not exist',
        details: { missingRoleIds: ['98', '99'] },
      });
      expect(calls).toEqual(['hashPassword', 'begin', 'insert', 'findRoles']);
    });

    it('rejects a weak password before hashing it', async () => {
      const register = registerCase.execute({
        email: 'editor@example.com',
        password: 'short',
        roleIds: [],
      });

      await expect(register).rejects.toMatchObject({ code: 'USER_PASSWORD_TOO_WEAK' });
      expect(credentials.hashPassword).not.toHaveBeenCalled();
    });

    it('rejects a malformed email before opening the transaction', async () => {
      const register = registerCase.execute({
        email: 'not-an-email',
        password: 'correct-horse-battery',
        roleIds: [],
      });

      await expect(register).rejects.toMatchObject({ code: 'USER_EMAIL_INVALID' });
      expect(transaction.run).not.toHaveBeenCalled();
    });

    it('refuses a duplicate email of the repository as taken and rolls the transaction back', async () => {
      repository.insert.mockResolvedValue({ outcome: UserRegisterInsertOutcomeEnum.DUPLICATE });

      const register = registerCase.execute({
        email: 'editor@example.com',
        password: 'correct-horse-battery',
        roleIds: [],
      });

      await expect(register).rejects.toMatchObject({
        code: 'USER_EMAIL_TAKEN',
        message: 'Email is already registered',
      });
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('passes a failing insert through as is and rolls the transaction back', async () => {
      repository.insert.mockRejectedValue(new Error('deadlock'));

      const register = registerCase.execute({
        email: 'editor@example.com',
        password: 'correct-horse-battery',
        roleIds: [],
      });

      await expect(register).rejects.toThrow('deadlock');
      expect(calls).not.toContain('commit');
    });

    it('rolls the transaction back when the roles fail to store', async () => {
      repository.insertUserRoles.mockRejectedValue(new Error('deadlock'));

      const register = registerCase.execute({
        email: 'editor@example.com',
        password: 'correct-horse-battery',
        roleIds: ['2'],
      });

      await expect(register).rejects.toThrow('deadlock');
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
