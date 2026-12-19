import { UserStatusEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserAccessService } from '../../services/user-access.service';
import { UserEnableCase } from '../user-enable.case';
import type {
  IUserAccessRepositoryPort,
  IUserEnableRepositoryPort,
  IUserTransactionPort,
} from '../../../outbound';

describe('UserEnableCase', () => {
  let calls: string[];
  let accessRepository: jest.Mocked<IUserAccessRepositoryPort>;
  let repository: jest.Mocked<IUserEnableRepositoryPort>;
  let transaction: jest.Mocked<IUserTransactionPort>;
  let logger: PinoLoggerMock;
  let enableCase: UserEnableCase;

  beforeEach(() => {
    calls = [];
    accessRepository = { findOne: jest.fn(), lockOne: jest.fn() };
    accessRepository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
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
        status: UserStatusEnum.DISABLED,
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
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    enableCase = new UserEnableCase(
      new UserAccessService(accessRepository),
      repository,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('stores the active status in one transaction and answers the user', async () => {
      const view = await enableCase.execute({ userId: '3' });

      expect(view).toEqual({
        id: '3',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(repository.update).toHaveBeenCalledWith({ id: '3', status: 'active' });
      expect(calls).toEqual(['begin', 'lockOne', 'update', 'findOne', 'commit']);
      expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User enabled');
    });

    it('writes nothing for a user that is already active', async () => {
      accessRepository.lockOne.mockResolvedValue({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        userRoles: [],
      });

      const view = await enableCase.execute({ userId: '3' });

      expect(view.status).toBe('active');
      expect(repository.update).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User enable was a no-op');
    });

    it('rejects an unknown user', async () => {
      accessRepository.lockOne.mockResolvedValue(null);

      const enable = enableCase.execute({ userId: '99' });

      await expect(enable).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
      expect(repository.update).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
