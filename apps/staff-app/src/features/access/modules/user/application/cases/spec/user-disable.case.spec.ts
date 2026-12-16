import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { UserDisableCase } from '../user-disable.case';
import type { IUserDisableRepositoryPort } from '../../../outbound';

describe('UserDisableCase', () => {
  let repository: jest.Mocked<IUserDisableRepositoryPort>;
  let logger: PinoLoggerMock;
  let disableCase: UserDisableCase;

  beforeEach(() => {
    repository = { updateStatus: jest.fn() };
    repository.updateStatus.mockResolvedValue(true);
    logger = makePinoLoggerMock();
    disableCase = new UserDisableCase(repository, logger);
  });

  it('stores the disabled status and answers it', async () => {
    const view = await disableCase.execute({ userId: '3', actorId: '1' });

    expect(view).toEqual({ id: '3', status: 'disabled' });
    expect(repository.updateStatus).toHaveBeenCalledWith({ id: '3', status: 'disabled' });
    expect(logger.info).toHaveBeenCalledWith({ id: '3' }, 'User disabled');
  });

  it('refuses to disable the author of the request and writes nothing', async () => {
    const disable = disableCase.execute({ userId: '1', actorId: '1' });

    await expect(disable).rejects.toMatchObject({
      code: IdentityExceptionCodeEnum.AUTH_SELF_DISABLE,
    });
    expect(repository.updateStatus).not.toHaveBeenCalled();
    expect(logger.info).not.toHaveBeenCalled();
  });

  it('rejects an unknown user', async () => {
    repository.updateStatus.mockResolvedValue(false);

    const disable = disableCase.execute({ userId: '99', actorId: '1' });

    await expect(disable).rejects.toMatchObject({
      code: IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND,
    });
    expect(logger.info).not.toHaveBeenCalled();
  });
});
