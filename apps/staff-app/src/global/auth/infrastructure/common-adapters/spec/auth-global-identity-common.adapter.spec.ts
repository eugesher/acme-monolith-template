import { PermissionCodeEnum } from '@acme-libs/kernel';
import type { IAuthCommonPort } from '@acme-staff/contracts/auth';

import { AuthGlobalIdentityCommonAdapter } from '../auth-global-identity-common.adapter';

describe('AuthGlobalIdentityCommonAdapter', () => {
  let auth: jest.Mocked<IAuthCommonPort>;
  let adapter: AuthGlobalIdentityCommonAdapter;

  beforeEach(() => {
    auth = { findSubject: jest.fn(), lockSubject: jest.fn() };
    adapter = new AuthGlobalIdentityCommonAdapter(auth);
  });

  describe('findSubject', () => {
    it('answers the id, the email and the permission codes of the subject the core finds', async () => {
      auth.findSubject.mockResolvedValue({
        id: 'user-1',
        email: 'ann@example.com',
        roles: [{ id: '1', name: 'admin' }],
        permissionCodes: [PermissionCodeEnum.LEDGER_READ],
      });

      const subject = await adapter.findSubject({ userId: 'user-1' });

      expect(subject).toEqual({
        id: 'user-1',
        email: 'ann@example.com',
        permissionCodes: ['ledger:read'],
      });
      expect(auth.findSubject).toHaveBeenCalledWith({ userId: 'user-1' });
    });

    it('answers no subject when the core finds no active staff user', async () => {
      auth.findSubject.mockResolvedValue(null);

      const subject = await adapter.findSubject({ userId: 'user-1' });

      expect(subject).toBeNull();
    });
  });
});
