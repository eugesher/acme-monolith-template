import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserReassignRolesCase } from '../user-reassign-roles.case';
import type {
  IUserAccessPort,
  IUserReassignRolesRepositoryPort,
  IUserTransactionPort,
} from '../../../outbound';

describe('UserReassignRolesCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IUserReassignRolesRepositoryPort>;
  let access: jest.Mocked<IUserAccessPort>;
  let transaction: jest.Mocked<IUserTransactionPort>;
  let logger: PinoLoggerMock;
  let reassignRolesCase: UserReassignRolesCase;

  beforeEach(() => {
    calls = [];
    repository = {
      lockUser: jest.fn(),
      findMany: jest.fn(),
      deleteUserRolesExcept: jest.fn(),
      insertUserRolesIgnore: jest.fn(),
    };
    repository.lockUser.mockImplementation(() => {
      calls.push('lockUser');

      return Promise.resolve({ id: 'user-1' });
    });
    repository.findMany.mockImplementation(() => {
      calls.push('findMany');

      return Promise.resolve([{ id: '2' }, { id: '3' }]);
    });
    repository.deleteUserRolesExcept.mockImplementation(() => {
      calls.push('deleteUserRolesExcept');

      return Promise.resolve();
    });
    repository.insertUserRolesIgnore.mockImplementation(() => {
      calls.push('insertUserRolesIgnore');

      return Promise.resolve();
    });
    access = { isManager: jest.fn() };
    access.isManager.mockImplementation(() => {
      calls.push('isManager');

      return Promise.resolve(true);
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    reassignRolesCase = new UserReassignRolesCase(repository, access, transaction, logger);
  });

  describe('execute', () => {
    it('locks the user, deletes the other roles and inserts the given ones in one transaction', async () => {
      const view = await reassignRolesCase.execute({
        userId: 'user-1',
        roleIds: ['2', '3'],
        actorId: 'admin-1',
      });

      expect(view).toEqual({ id: 'user-1', roleIds: ['2', '3'] });
      expect(repository.lockUser).toHaveBeenCalledWith('user-1');
      expect(repository.deleteUserRolesExcept).toHaveBeenCalledWith({
        userId: 'user-1',
        roleIds: ['2', '3'],
      });
      expect(repository.insertUserRolesIgnore).toHaveBeenCalledWith([
        { userId: 'user-1', roleId: '2' },
        { userId: 'user-1', roleId: '3' },
      ]);
      expect(calls).toEqual([
        'begin',
        'lockUser',
        'findMany',
        'deleteUserRolesExcept',
        'insertUserRolesIgnore',
        'isManager',
        'commit',
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        { id: 'user-1', userRoles: [{ roleId: '2' }, { roleId: '3' }] },
        'Roles reassigned',
      );
    });

    it('rolls the change back when it takes access:manage from its own author', async () => {
      access.isManager.mockResolvedValue(false);

      const reassign = reassignRolesCase.execute({
        userId: 'user-1',
        roleIds: ['2'],
        actorId: 'admin-1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST,
        message: 'This change would leave you without access:manage',
      });
      expect(access.isManager).toHaveBeenCalledWith('admin-1');
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rejects an unknown user and changes nothing', async () => {
      repository.lockUser.mockResolvedValue(null);

      const reassign = reassignRolesCase.execute({
        userId: 'ghost',
        roleIds: ['2'],
        actorId: 'admin-1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND,
      });
      expect(repository.deleteUserRolesExcept).not.toHaveBeenCalled();
      expect(calls).not.toContain('commit');
    });

    it('rejects a role that is not stored and changes nothing', async () => {
      const reassign = reassignRolesCase.execute({
        userId: 'user-1',
        roleIds: ['2', '99'],
        actorId: 'admin-1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_ROLE_NOT_FOUND,
        message: 'Role 99 was not found',
      });
      expect(calls).toEqual(['begin', 'lockUser', 'findMany']);
    });

    it('clears the roles with an empty list', async () => {
      const view = await reassignRolesCase.execute({
        userId: 'user-1',
        roleIds: [],
        actorId: 'admin-1',
      });

      expect(view).toEqual({ id: 'user-1', roleIds: [] });
      expect(repository.deleteUserRolesExcept).toHaveBeenCalledWith({
        userId: 'user-1',
        roleIds: [],
      });
      expect(repository.insertUserRolesIgnore).toHaveBeenCalledWith([]);
    });
  });
});
