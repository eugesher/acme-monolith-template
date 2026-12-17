import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserDisableCase } from '../user-disable.case';
import type {
  IUserAccessPort,
  IUserDisableRepositoryPort,
  IUserTransactionPort,
} from '../../../outbound';

describe('UserDisableCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IUserDisableRepositoryPort>;
  let access: jest.Mocked<IUserAccessPort>;
  let transaction: jest.Mocked<IUserTransactionPort>;
  let logger: PinoLoggerMock;
  let disableCase: UserDisableCase;

  beforeEach(() => {
    calls = [];
    repository = { updateStatus: jest.fn() };
    repository.updateStatus.mockImplementation(() => {
      calls.push('updateStatus');

      return Promise.resolve(true);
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
    disableCase = new UserDisableCase(repository, access, transaction, logger);
  });

  describe('execute', () => {
    it('stores the disabled status and checks the author in one transaction', async () => {
      const view = await disableCase.execute({ userId: '3', actorId: '1' });

      expect(view).toEqual({ id: '3', status: 'disabled' });
      expect(repository.updateStatus).toHaveBeenCalledWith({ id: '3', status: 'disabled' });
      expect(access.isManager).toHaveBeenCalledWith('1');
      expect(calls).toEqual(['begin', 'updateStatus', 'isManager', 'commit']);
      expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User disabled');
    });

    it('refuses to disable the author of the request and opens no transaction', async () => {
      const disable = disableCase.execute({ userId: '1', actorId: '1' });

      await expect(disable).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_SELF_DISABLE,
      });
      expect(transaction.run).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rolls the change back when its author no longer has access:manage', async () => {
      access.isManager.mockResolvedValue(false);

      const disable = disableCase.execute({ userId: '3', actorId: '1' });

      await expect(disable).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST,
      });
      expect(calls).toEqual(['begin', 'updateStatus']);
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('rejects an unknown user', async () => {
      repository.updateStatus.mockResolvedValue(false);

      const disable = disableCase.execute({ userId: '99', actorId: '1' });

      await expect(disable).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND,
      });
      expect(calls).toEqual(['begin']);
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
