import { AuthCommonAccessLostException, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import { RoleIdentityCommonAdapter } from '../role-identity-common.adapter';

describe('RoleIdentityCommonAdapter', () => {
  let auth: jest.Mocked<IAuthCommonPort>;
  let adapter: RoleIdentityCommonAdapter;

  beforeEach(() => {
    auth = { assertManages: jest.fn(), findIdentity: jest.fn() };
    adapter = new RoleIdentityCommonAdapter(auth);
  });

  describe('assertManages', () => {
    it('passes for a user who still manages access', async () => {
      await expect(adapter.assertManages({ userId: '1' })).resolves.toBeUndefined();
      expect(auth.assertManages).toHaveBeenCalledWith({ userId: '1' });
    });

    it('answers a lost access with ROLE_OWN_ACCESS_LOST', async () => {
      auth.assertManages.mockRejectedValue(new AuthCommonAccessLostException());

      await expect(adapter.assertManages({ userId: '1' })).rejects.toMatchObject({
        code: 'ROLE_OWN_ACCESS_LOST',
      });
    });

    it('lets any other error through as it is', async () => {
      const error = new Error('database is down');

      auth.assertManages.mockRejectedValue(error);

      await expect(adapter.assertManages({ userId: '1' })).rejects.toBe(error);
    });
  });
});
