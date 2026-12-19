import { UserStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserAccessService } from '../../services/user-access.service';
import { UserReassignRolesCase } from '../user-reassign-roles.case';
import type {
  IUserAccessRepositoryPort,
  IUserIdentityPort,
  IUserReassignRolesRepositoryPort,
  IUserTransactionPort,
} from '../../../outbound';

describe('UserReassignRolesCase', () => {
  let calls: string[];
  let accessRepository: jest.Mocked<IUserAccessRepositoryPort>;
  let repository: jest.Mocked<IUserReassignRolesRepositoryPort>;
  let identity: jest.Mocked<IUserIdentityPort>;
  let transaction: jest.Mocked<IUserTransactionPort>;
  let logger: PinoLoggerMock;
  let reassignRolesCase: UserReassignRolesCase;

  beforeEach(() => {
    calls = [];
    accessRepository = { findOne: jest.fn(), lockOne: jest.fn() };
    accessRepository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        userRoles: [{ roleId: '1' }, { roleId: '2' }],
      });
    });
    repository = {
      findRoles: jest.fn(),
      insertUserRoles: jest.fn(),
      deleteUserRoles: jest.fn(),
    };
    repository.findRoles.mockImplementation(() => {
      calls.push('findRoles');

      return Promise.resolve([
        { id: '2', name: 'editor' },
        { id: '4', name: 'auditor' },
      ]);
    });
    repository.insertUserRoles.mockImplementation(() => {
      calls.push('insertUserRoles');

      return Promise.resolve();
    });
    repository.deleteUserRoles.mockImplementation(() => {
      calls.push('deleteUserRoles');

      return Promise.resolve();
    });
    identity = { isManager: jest.fn() };
    identity.isManager.mockImplementation(() => {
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
    reassignRolesCase = new UserReassignRolesCase(
      new UserAccessService(accessRepository),
      repository,
      identity,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('locks the user and changes only the roles that differ in one transaction', async () => {
      const view = await reassignRolesCase.execute({
        userId: '3',
        roleIds: ['4', '2', '4'],
        actorId: '1',
      });

      expect(view).toEqual({
        data: [
          { id: '2', name: 'editor' },
          { id: '4', name: 'auditor' },
        ],
      });
      expect(repository.deleteUserRoles).toHaveBeenCalledWith({ userId: '3', roleIds: ['1'] });
      expect(repository.insertUserRoles).toHaveBeenCalledWith({ userId: '3', roleIds: ['4'] });
      expect(identity.isManager).toHaveBeenCalledWith({ userId: '1' });
      expect(calls).toEqual([
        'begin',
        'lockOne',
        'findRoles',
        'deleteUserRoles',
        'insertUserRoles',
        'isManager',
        'commit',
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '3', userRoles: [{ roleId: '2' }, { roleId: '4' }] },
        'User roles reassigned',
      );
    });

    it('writes nothing for the roles the user already holds', async () => {
      repository.findRoles.mockResolvedValue([
        { id: '1', name: 'admin' },
        { id: '2', name: 'editor' },
      ]);

      const view = await reassignRolesCase.execute({
        userId: '3',
        roleIds: ['2', '1'],
        actorId: '1',
      });

      expect(view).toEqual({
        data: [
          { id: '1', name: 'admin' },
          { id: '2', name: 'editor' },
        ],
      });
      expect(calls).toEqual(['begin', 'lockOne', 'commit']);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '3', userRoles: [{ roleId: '1' }, { roleId: '2' }] },
        'User roles reassign was a no-op',
      );
    });

    it('rolls the change back when it takes access:manage from its own author', async () => {
      identity.isManager.mockResolvedValue(false);

      const reassign = reassignRolesCase.execute({ userId: '3', roleIds: ['2'], actorId: '1' });

      await expect(reassign).rejects.toMatchObject({
        code: 'USER_OWN_ACCESS_LOST',
        message: 'This change would leave you without access:manage',
      });
      expect(calls).not.toContain('commit');
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rejects an unknown user and changes nothing', async () => {
      accessRepository.lockOne.mockResolvedValue(null);

      const reassign = reassignRolesCase.execute({ userId: '99', roleIds: ['2'], actorId: '1' });

      await expect(reassign).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
      expect(calls).toEqual(['begin']);
    });

    it('rejects roles that are not stored, names them and changes nothing', async () => {
      const reassign = reassignRolesCase.execute({
        userId: '3',
        roleIds: ['2', '98', '99'],
        actorId: '1',
      });

      await expect(reassign).rejects.toMatchObject({
        code: 'USER_ROLE_NOT_FOUND',
        message: 'Some of the roles do not exist',
        details: { missingRoleIds: ['98', '99'] },
      });
      expect(calls).toEqual(['begin', 'lockOne', 'findRoles']);
    });

    it('clears the roles with an empty list', async () => {
      repository.findRoles.mockResolvedValue([]);

      const view = await reassignRolesCase.execute({ userId: '3', roleIds: [], actorId: '1' });

      expect(view).toEqual({ data: [] });
      expect(repository.deleteUserRoles).toHaveBeenCalledWith({
        userId: '3',
        roleIds: ['1', '2'],
      });
      expect(repository.insertUserRoles).toHaveBeenCalledWith({ userId: '3', roleIds: [] });
    });
  });
});
