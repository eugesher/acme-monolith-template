import { AuthCommonExistsAccessManagerCase } from '../auth-common-exists-access-manager.case';
import type { IAuthCommonExistsAccessManagerRepositoryPort } from '../../../outbound';

describe('AuthCommonExistsAccessManagerCase', () => {
  let repository: jest.Mocked<IAuthCommonExistsAccessManagerRepositoryPort>;
  let existsAccessManagerCase: AuthCommonExistsAccessManagerCase;

  beforeEach(() => {
    repository = { existsActiveByPermission: jest.fn() };
    existsAccessManagerCase = new AuthCommonExistsAccessManagerCase(repository);
  });

  describe('execute', () => {
    it.each([true, false])(
      'answers %s as the repository does for an active user with access:manage',
      async (isStored) => {
        repository.existsActiveByPermission.mockResolvedValue(isStored);

        const exists = await existsAccessManagerCase.execute();

        expect(exists).toBe(isStored);
        expect(repository.existsActiveByPermission).toHaveBeenCalledWith('access:manage');
      },
    );
  });
});
