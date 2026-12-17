import { PermissionCodeEnum } from '@acme-libs/kernel';
import type { IAuthCommonPort } from '@acme-staff/contracts/auth';

import { UserAccessCommonAdapter } from '../user-access-common.adapter';

describe('UserAccessCommonAdapter', () => {
  let auth: jest.Mocked<IAuthCommonPort>;
  let adapter: UserAccessCommonAdapter;

  beforeEach(() => {
    auth = { findSubject: jest.fn(), lockSubject: jest.fn() };
    adapter = new UserAccessCommonAdapter(auth);
  });

  describe('isManager', () => {
    it.each([
      [true, [PermissionCodeEnum.LEDGER_READ, PermissionCodeEnum.ACCESS_MANAGE]],
      [false, [PermissionCodeEnum.LEDGER_READ]],
    ])(
      'answers %s for an active user with the permissions %j',
      async (expected, permissionCodes) => {
        auth.lockSubject.mockResolvedValue({
          id: 'admin-1',
          email: 'admin@example.com',
          roles: ['admin'],
          permissionCodes,
        });

        const isManager = await adapter.isManager('admin-1');

        expect(isManager).toBe(expected);
        expect(auth.lockSubject).toHaveBeenCalledWith({ userId: 'admin-1' });
      },
    );

    it('answers false when no active user matches', async () => {
      auth.lockSubject.mockResolvedValue(null);

      const isManager = await adapter.isManager('ghost');

      expect(isManager).toBe(false);
    });
  });
});
