import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { AccountStatusEnum } from '@acme-core/domain/account';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { UserAggregate, UserOwnAccessLostException, type IUserReconstitute } from '../../../domain';
import { UserReassignRolesCase } from '../user-reassign-roles.case';
import type {
  IUserIdentityPort,
  IUserReadRepositoryPort,
  IUserRepositoryPort,
} from '../../../outbound';
import type { IUserReassignRolesCommand } from '../../types';

describe('UserReassignRolesCase', () => {
  let calls: string[];
  let command: IUserReassignRolesCommand;
  let record: IUserReconstitute;
  let repository: jest.Mocked<IUserRepositoryPort>;
  let readRepository: jest.Mocked<IUserReadRepositoryPort>;
  let identity: jest.Mocked<IUserIdentityPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let reassignRolesCase: UserReassignRolesCase;

  beforeEach(() => {
    calls = [];
    command = { userId: '4', roleIds: ['5', '2'], actorId: '1' };
    record = {
      id: '4',
      email: 'editor@example.com',
      status: AccountStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      roleIds: ['2', '3'],
    };
    repository = { lockOne: jest.fn(), insert: jest.fn(), update: jest.fn() };
    repository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(UserAggregate.reconstitute(record));
    });
    repository.update.mockImplementation((user) => {
      calls.push('update');

      const { status, roleIds } = user.toSnapshot();

      return Promise.resolve(
        UserAggregate.reconstitute({ ...record, status, roleIds: [...roleIds].sort() }),
      );
    });
    readRepository = { list: jest.fn(), findOne: jest.fn(), findRoles: jest.fn() };
    readRepository.findRoles.mockImplementation(() => {
      calls.push('findRoles');

      return Promise.resolve([
        { id: '2', name: 'editor' },
        { id: '5', name: 'auditor' },
      ]);
    });
    identity = { assertManages: jest.fn() };
    identity.assertManages.mockImplementation(() => {
      calls.push('assertManages');

      return Promise.resolve();
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    reassignRolesCase = new UserReassignRolesCase(
      repository,
      readRepository,
      identity,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('writes the roles under the lock, checks the access of the actor and answers the roles by id', async () => {
      const view = await reassignRolesCase.execute(command);

      expect(view).toEqual({
        data: [
          { id: '2', name: 'editor' },
          { id: '5', name: 'auditor' },
        ],
      });
      expect(readRepository.findRoles).toHaveBeenCalledWith(['5', '2']);
      expect(identity.assertManages).toHaveBeenCalledWith({ userId: '1' });
      expect(calls).toEqual(['begin', 'lockOne', 'findRoles', 'update', 'assertManages', 'commit']);
    });

    it('logs the stored roles after the commit', async () => {
      await reassignRolesCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith(
        { id: '4', userRoles: [{ roleId: '2' }, { roleId: '5' }] },
        'User roles reassigned',
      );
    });

    it('writes nothing and logs the stored order for the roles the user already has', async () => {
      readRepository.findRoles.mockResolvedValue([
        { id: '2', name: 'editor' },
        { id: '3', name: 'viewer' },
      ]);

      const view = await reassignRolesCase.execute({ ...command, roleIds: ['3', '2'] });

      expect(view).toEqual({
        data: [
          { id: '2', name: 'editor' },
          { id: '3', name: 'viewer' },
        ],
      });
      expect(repository.update).not.toHaveBeenCalled();
      expect(identity.assertManages).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { id: '4', userRoles: [{ roleId: '2' }, { roleId: '3' }] },
        'User roles reassign was a no-op',
      );
    });

    it('refuses roles that do not exist with USER_ROLE_NOT_FOUND', async () => {
      readRepository.findRoles.mockResolvedValue([{ id: '2', name: 'editor' }]);

      await expect(reassignRolesCase.execute(command)).rejects.toMatchObject({
        code: 'USER_ROLE_NOT_FOUND',
        details: { missingRoleIds: ['5'] },
      });
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('refuses a user that does not exist with USER_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(reassignRolesCase.execute(command)).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
      });
      expect(readRepository.findRoles).not.toHaveBeenCalled();
    });

    it('announces nothing when the actor would lose their own access', async () => {
      identity.assertManages.mockRejectedValue(new UserOwnAccessLostException());

      await expect(reassignRolesCase.execute(command)).rejects.toMatchObject({
        code: 'USER_OWN_ACCESS_LOST',
      });
      expect(calls).not.toContain('commit');
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
