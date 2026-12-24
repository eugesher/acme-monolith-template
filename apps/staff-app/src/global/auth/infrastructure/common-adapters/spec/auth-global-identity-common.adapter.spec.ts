import { PermissionCodeEnum, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import { AuthGlobalIdentityCommonAdapter } from '../auth-global-identity-common.adapter';

describe('AuthGlobalIdentityCommonAdapter', () => {
  let auth: jest.Mocked<IAuthCommonPort>;
  let adapter: AuthGlobalIdentityCommonAdapter;

  beforeEach(() => {
    auth = { assertManages: jest.fn(), findIdentity: jest.fn() };
    adapter = new AuthGlobalIdentityCommonAdapter(auth);
  });

  describe('findIdentity', () => {
    it('answers the id, the email and the permission codes of the identity', async () => {
      auth.findIdentity.mockResolvedValue({
        id: 'user-1',
        email: 'ann@example.com',
        roles: [{ id: '1', name: 'admin' }],
        permissionCodes: [PermissionCodeEnum.LEDGER_READ],
      });

      const identity = await adapter.findIdentity({ userId: 'user-1' });

      expect(identity).toEqual({
        id: 'user-1',
        email: 'ann@example.com',
        permissionCodes: ['ledger:read'],
      });
      expect(auth.findIdentity).toHaveBeenCalledWith({ userId: 'user-1' });
    });

    it('answers null when there is no active user', async () => {
      auth.findIdentity.mockResolvedValue(null);

      const identity = await adapter.findIdentity({ userId: 'user-1' });

      expect(identity).toBeNull();
    });
  });
});
