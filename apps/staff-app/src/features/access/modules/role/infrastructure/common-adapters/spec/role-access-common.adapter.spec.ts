import type { IAuthCommonPort } from '@acme-staff/contracts/auth';

import { RoleAccessCommonAdapter } from '../role-access-common.adapter';

describe('RoleAccessCommonAdapter', () => {
  let authCommon: jest.Mocked<IAuthCommonPort>;
  let adapter: RoleAccessCommonAdapter;

  beforeEach(() => {
    authCommon = { findSubject: jest.fn(), lockAccess: jest.fn(), existsAccessManager: jest.fn() };
    adapter = new RoleAccessCommonAdapter(authCommon);
  });

  describe('lock', () => {
    it('takes the access lock of the auth common module', async () => {
      await adapter.lock();

      expect(authCommon.lockAccess).toHaveBeenCalledTimes(1);
    });
  });

  describe('existsManager', () => {
    it.each([true, false])('answers %s as the auth common module does', async (isManaged) => {
      authCommon.existsAccessManager.mockResolvedValue(isManaged);

      const exists = await adapter.existsManager();

      expect(exists).toBe(isManaged);
    });
  });
});
