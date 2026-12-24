import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { AuthGlobalFindCurrentUserCase } from '../auth-global-find-current-user.case';
import type { IAuthGlobalCredentialsPort, IAuthGlobalIdentityPort } from '../../../outbound';

describe('AuthGlobalFindCurrentUserCase', () => {
  let credentials: jest.Mocked<IAuthGlobalCredentialsPort>;
  let identity: jest.Mocked<IAuthGlobalIdentityPort>;
  let findCurrentUserCase: AuthGlobalFindCurrentUserCase;

  beforeEach(() => {
    credentials = { verifyAccessToken: jest.fn() };
    credentials.verifyAccessToken.mockResolvedValue('user-1');
    identity = { findIdentity: jest.fn() };
    findCurrentUserCase = new AuthGlobalFindCurrentUserCase(credentials, identity);
  });

  describe('execute', () => {
    it('answers the id, the email and the permission codes of the user the token names', async () => {
      identity.findIdentity.mockResolvedValue({
        id: 'user-1',
        email: 'ann@example.com',
        permissionCodes: [PermissionCodeEnum.LEDGER_READ],
      });

      const user = await findCurrentUserCase.execute({ token: 'access-token' });

      expect(user).toEqual({
        id: 'user-1',
        email: 'ann@example.com',
        permissionCodes: ['ledger:read'],
      });
      expect(credentials.verifyAccessToken).toHaveBeenCalledWith('access-token');
      expect(identity.findIdentity).toHaveBeenCalledWith({ userId: 'user-1' });
    });

    it('answers no user for a token that does not verify, without looking for an identity', async () => {
      credentials.verifyAccessToken.mockResolvedValue(null);

      const user = await findCurrentUserCase.execute({ token: 'access-token' });

      expect(user).toBeNull();
      expect(identity.findIdentity).not.toHaveBeenCalled();
    });

    it('answers no user when identity knows no active user', async () => {
      identity.findIdentity.mockResolvedValue(null);

      const user = await findCurrentUserCase.execute({ token: 'access-token' });

      expect(user).toBeNull();
    });
  });
});
