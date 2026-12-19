import { UserStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserAccessService } from '../../services/user-access.service';
import { UserDisableCase } from '../user-disable.case';
import type {
  IUserAccessRepositoryPort,
  IUserDisableRepositoryPort,
  IUserIdentityPort,
  IUserTransactionPort,
} from '../../../outbound';

describe('UserDisableCase', () => {
  let calls: string[];
  let accessRepository: jest.Mocked<IUserAccessRepositoryPort>;
  let repository: jest.Mocked<IUserDisableRepositoryPort>;
  let identity: jest.Mocked<IUserIdentityPort>;
  let transaction: jest.Mocked<IUserTransactionPort>;
  let logger: PinoLoggerMock;
  let disableCase: UserDisableCase;

  beforeEach(() => {
    calls = [];
    accessRepository = { findOne: jest.fn(), lockOne: jest.fn() };
    accessRepository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.DISABLED,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        userRoles: [{ roleId: '2' }],
      });
    });
    accessRepository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        userRoles: [{ roleId: '2' }],
      });
    });
    repository = { update: jest.fn() };
    repository.update.mockImplementation(() => {
      calls.push('update');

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
    disableCase = new UserDisableCase(
      new UserAccessService(accessRepository),
      repository,
      identity,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('stores the disabled status and checks the author in one transaction', async () => {
      const view = await disableCase.execute({ userId: '3', actorId: '1' });

      expect(view).toEqual({
        id: '3',
        email: 'editor@example.com',
        status: 'disabled',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(repository.update).toHaveBeenCalledWith({ id: '3', status: 'disabled' });
      expect(identity.isManager).toHaveBeenCalledWith({ userId: '1' });
      expect(calls).toEqual(['begin', 'lockOne', 'update', 'isManager', 'findOne', 'commit']);
      expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User disabled');
    });

    it('writes nothing for a user that is already disabled', async () => {
      accessRepository.lockOne.mockResolvedValue({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.DISABLED,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        userRoles: [],
      });

      const view = await disableCase.execute({ userId: '3', actorId: '1' });

      expect(view.status).toBe('disabled');
      expect(calls).toEqual(['begin', 'commit']);
      expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User disable was a no-op');
    });

    it('refuses to disable the author of the request and opens no transaction', async () => {
      const disable = disableCase.execute({ userId: '1', actorId: '1' });

      await expect(disable).rejects.toMatchObject({ code: 'USER_SELF_DISABLE' });
      expect(transaction.run).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rolls the change back when its author no longer has access:manage', async () => {
      identity.isManager.mockResolvedValue(false);

      const disable = disableCase.execute({ userId: '3', actorId: '1' });

      await expect(disable).rejects.toMatchObject({ code: 'USER_OWN_ACCESS_LOST' });
      expect(calls).toEqual(['begin', 'lockOne', 'update']);
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rejects an unknown user', async () => {
      accessRepository.lockOne.mockResolvedValue(null);

      const disable = disableCase.execute({ userId: '99', actorId: '1' });

      await expect(disable).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
      expect(calls).toEqual(['begin']);
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
