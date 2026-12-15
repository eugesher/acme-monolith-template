import { AuthCommonLockAccessCase } from '../auth-common-lock-access.case';
import type { IAuthCommonLockAccessRepositoryPort } from '../../../outbound';

describe('AuthCommonLockAccessCase', () => {
  let repository: jest.Mocked<IAuthCommonLockAccessRepositoryPort>;
  let lockAccessCase: AuthCommonLockAccessCase;

  beforeEach(() => {
    repository = { lockByCode: jest.fn() };
    repository.lockByCode.mockResolvedValue(undefined);
    lockAccessCase = new AuthCommonLockAccessCase(repository);
  });

  describe('execute', () => {
    it('locks the grants of access:manage', async () => {
      await lockAccessCase.execute();

      expect(repository.lockByCode).toHaveBeenCalledWith('access:manage');
    });
  });
});
