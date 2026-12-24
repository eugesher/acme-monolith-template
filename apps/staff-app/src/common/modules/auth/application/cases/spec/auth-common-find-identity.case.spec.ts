import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { AuthCommonFindIdentityCase } from '../auth-common-find-identity.case';
import type { IAuthCommonReadRepositoryPort } from '../../../outbound';

describe('AuthCommonFindIdentityCase', () => {
  let readRepository: jest.Mocked<IAuthCommonReadRepositoryPort>;
  let findIdentityCase: AuthCommonFindIdentityCase;

  beforeEach(() => {
    readRepository = { findActiveOne: jest.fn(), lockActiveOne: jest.fn() };
    readRepository.findActiveOne.mockResolvedValue({
      id: '1',
      email: 'admin@example.com',
      roles: [
        {
          id: '1',
          name: 'admin',
          permissionCodes: [PermissionCodeEnum.ACCESS_MANAGE, PermissionCodeEnum.LEDGER_READ],
        },
        { id: '2', name: 'auditor', permissionCodes: [PermissionCodeEnum.LEDGER_READ] },
      ],
    });
    findIdentityCase = new AuthCommonFindIdentityCase(readRepository);
  });

  describe('execute', () => {
    it('answers the active user with the names of the roles and the codes of all of them', async () => {
      const identity = await findIdentityCase.execute({ userId: '1' });

      expect(identity).toEqual({
        id: '1',
        email: 'admin@example.com',
        roles: [
          { id: '1', name: 'admin' },
          { id: '2', name: 'auditor' },
        ],
        permissionCodes: ['access:manage', 'ledger:read'],
      });
      expect(readRepository.findActiveOne).toHaveBeenCalledWith('1');
    });

    it('answers null when there is no active user', async () => {
      readRepository.findActiveOne.mockResolvedValue(null);

      await expect(findIdentityCase.execute({ userId: '1' })).resolves.toBeNull();
    });
  });
});
