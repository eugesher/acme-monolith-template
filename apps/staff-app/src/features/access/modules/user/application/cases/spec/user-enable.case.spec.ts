import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserEnableCase } from '../user-enable.case';
import type { IUserEnableRepositoryPort } from '../../../outbound';

describe('UserEnableCase', () => {
  let repository: jest.Mocked<IUserEnableRepositoryPort>;
  let logger: PinoLoggerMock;
  let enableCase: UserEnableCase;

  beforeEach(() => {
    repository = { updateStatus: jest.fn() };
    repository.updateStatus.mockResolvedValue(true);
    logger = makePinoLoggerMock();
    enableCase = new UserEnableCase(repository, logger);
  });

  describe('execute', () => {
    it('stores the active status and answers it', async () => {
      const view = await enableCase.execute({ userId: '3' });

      expect(view).toEqual({ id: '3', status: 'active' });
      expect(repository.updateStatus).toHaveBeenCalledWith({ id: '3', status: 'active' });
      expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User enabled');
    });

    it('rejects an unknown user', async () => {
      repository.updateStatus.mockResolvedValue(false);

      const enable = enableCase.execute({ userId: '99' });

      await expect(enable).rejects.toMatchObject({
        code: IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND,
      });
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
