import { PermissionCodeEnum } from '@acme-libs/kernel';
import type { IAuthCommonPort } from '@acme-staff/contracts/auth';

import { RoleAccessCommonAdapter } from '../role-access-common.adapter';

describe('RoleAccessCommonAdapter', () => {
  let authCommon: jest.Mocked<IAuthCommonPort>;
  let adapter: RoleAccessCommonAdapter;

  beforeEach(() => {
    authCommon = { findSubject: jest.fn() };
    adapter = new RoleAccessCommonAdapter(authCommon);
  });

  describe('isManager', () => {
    it.each([
      [true, [PermissionCodeEnum.LEDGER_READ, PermissionCodeEnum.ACCESS_MANAGE]],
      [false, [PermissionCodeEnum.LEDGER_READ]],
    ])(
      'answers %s for an active user with the permissions %j',
      async (expected, permissionCodes) => {
        authCommon.findSubject.mockResolvedValue({
          id: 'admin-1',
          email: 'admin@example.com',
          roles: ['admin'],
          permissionCodes,
        });

        const isManager = await adapter.isManager('admin-1');

        expect(isManager).toBe(expected);
        expect(authCommon.findSubject).toHaveBeenCalledWith({ userId: 'admin-1' });
      },
    );

    it('answers false when no active user matches', async () => {
      authCommon.findSubject.mockResolvedValue(null);

      const isManager = await adapter.isManager('ghost');

      expect(isManager).toBe(false);
    });
  });
});
