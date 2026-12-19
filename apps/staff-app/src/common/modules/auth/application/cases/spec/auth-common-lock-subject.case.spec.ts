import { PermissionCodeEnum } from '@acme-libs/kernel';

import { AuthCommonLockSubjectCase } from '../auth-common-lock-subject.case';
import type { IAuthCommonLockSubjectRepositoryPort } from '../../../outbound';

describe('AuthCommonLockSubjectCase', () => {
  let repository: jest.Mocked<IAuthCommonLockSubjectRepositoryPort>;
  let lockSubjectCase: AuthCommonLockSubjectCase;

  beforeEach(() => {
    repository = { lockActiveOne: jest.fn() };
    repository.lockActiveOne.mockResolvedValue({
      id: 'user-1',
      email: 'editor@example.com',
      userRoles: [
        {
          role: {
            id: '2',
            name: 'editor',
            rolePermissions: [{ code: PermissionCodeEnum.LEDGER_READ }],
          },
        },
      ],
    });
    lockSubjectCase = new AuthCommonLockSubjectCase(repository);
  });

  describe('execute', () => {
    it('locks the active user and answers it with its roles and permission codes', async () => {
      const subject = await lockSubjectCase.execute({ userId: 'user-1' });

      expect(subject).toEqual({
        id: 'user-1',
        email: 'editor@example.com',
        roles: [{ id: '2', name: 'editor' }],
        permissionCodes: ['ledger:read'],
      });
      expect(repository.lockActiveOne).toHaveBeenCalledWith('user-1');
    });

    it('answers null when no active user matches', async () => {
      repository.lockActiveOne.mockResolvedValue(null);

      const subject = await lockSubjectCase.execute({ userId: 'ghost' });

      expect(subject).toBeNull();
    });
  });
});
