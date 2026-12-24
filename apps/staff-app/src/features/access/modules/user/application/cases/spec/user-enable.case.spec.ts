import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { AccountStatusEnum } from '@acme-core/domain/account';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { UserAggregate, type IUserReconstitute } from '../../../domain';
import { UserEnableCase } from '../user-enable.case';
import type { IUserRepositoryPort } from '../../../outbound';

describe('UserEnableCase', () => {
  let calls: string[];
  let record: IUserReconstitute;
  let repository: jest.Mocked<IUserRepositoryPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let enableCase: UserEnableCase;

  beforeEach(() => {
    calls = [];
    record = {
      id: '4',
      email: 'editor@example.com',
      status: AccountStatusEnum.DISABLED,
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
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    enableCase = new UserEnableCase(repository, transaction, logger);
  });

  describe('execute', () => {
    it('enables the user under the lock and answers it as stored', async () => {
      const view = await enableCase.execute({ userId: '4' });

      expect(view).toMatchObject({ id: '4', status: 'active' });
      expect(calls).toEqual(['begin', 'lockOne', 'update', 'commit']);
    });

    it('logs the change after the commit', async () => {
      await enableCase.execute({ userId: '4' });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '4' }, 'User enabled');
    });

    it('writes nothing and logs a no-op for an active user', async () => {
      record = { ...record, status: AccountStatusEnum.ACTIVE };

      const view = await enableCase.execute({ userId: '4' });

      expect(view).toMatchObject({ id: '4', status: 'active' });
      expect(repository.update).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith({ id: '4' }, 'User enable was a no-op');
    });

    it('refuses a user that does not exist with USER_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(enableCase.execute({ userId: '99' })).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
      });
    });
  });
});
