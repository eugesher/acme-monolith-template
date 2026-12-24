import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { AccountStatusEnum } from '@acme-core/domain/account';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { UserAggregate, UserOwnAccessLostException, type IUserReconstitute } from '../../../domain';
import { UserDisableCase } from '../user-disable.case';
import type { IUserIdentityPort, IUserRepositoryPort } from '../../../outbound';

describe('UserDisableCase', () => {
  let calls: string[];
  let record: IUserReconstitute;
  let repository: jest.Mocked<IUserRepositoryPort>;
  let identity: jest.Mocked<IUserIdentityPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let disableCase: UserDisableCase;

  beforeEach(() => {
    calls = [];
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
    disableCase = new UserDisableCase(repository, identity, transaction, logger);
  });

  describe('execute', () => {
    it('disables the user under the lock, then checks that the actor still manages access', async () => {
      const view = await disableCase.execute({ userId: '4', actorId: '1' });

      expect(view).toMatchObject({ id: '4', status: 'disabled' });
      expect(repository.lockOne).toHaveBeenCalledWith('4');
      expect(identity.assertManages).toHaveBeenCalledWith({ userId: '1' });
      expect(calls).toEqual(['begin', 'lockOne', 'update', 'assertManages', 'commit']);
    });

    it('logs the change after the commit', async () => {
      await disableCase.execute({ userId: '4', actorId: '1' });

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(logger.info).toHaveBeenCalledWith({ id: '4' }, 'User disabled');
    });

    it('writes nothing and logs a no-op for a user already disabled', async () => {
      record = { ...record, status: AccountStatusEnum.DISABLED };

      const view = await disableCase.execute({ userId: '4', actorId: '1' });

      expect(view).toMatchObject({ id: '4', status: 'disabled' });
      expect(repository.update).not.toHaveBeenCalled();
      expect(identity.assertManages).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith({ id: '4' }, 'User disable was a no-op');
    });

    it('refuses a user that does not exist with USER_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(disableCase.execute({ userId: '99', actorId: '1' })).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
      });
    });

    it('announces nothing when the actor lost their own access', async () => {
      identity.assertManages.mockRejectedValue(new UserOwnAccessLostException());

      await expect(disableCase.execute({ userId: '4', actorId: '1' })).rejects.toMatchObject({
        code: 'USER_OWN_ACCESS_LOST',
      });
      expect(calls).not.toContain('commit');
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
