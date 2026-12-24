import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { AuthCommonAssertManagesCase } from '../auth-common-assert-manages.case';
import type { IAuthCommonReadRepositoryPort } from '../../../outbound';

describe('AuthCommonAssertManagesCase', () => {
  let readRepository: jest.Mocked<IAuthCommonReadRepositoryPort>;
  let assertManagesCase: AuthCommonAssertManagesCase;

  beforeEach(() => {
    readRepository = { findActiveOne: jest.fn(), lockActiveOne: jest.fn() };
    assertManagesCase = new AuthCommonAssertManagesCase(readRepository);
  });

  describe('execute', () => {
    it('reads the user under a lock and passes for one who manages access', async () => {
      readRepository.lockActiveOne.mockResolvedValue({
        id: '1',
        email: 'admin@example.com',
        roles: [{ id: '1', name: 'admin', permissionCodes: [PermissionCodeEnum.ACCESS_MANAGE] }],
      });

      await expect(assertManagesCase.execute({ userId: '1' })).resolves.toBeUndefined();
      expect(readRepository.lockActiveOne).toHaveBeenCalledWith('1');
    });

    it.each([
      ['a user without access:manage', { id: '1', email: 'admin@example.com', roles: [] }],
      ['a user who is not active any more', null],
    ])('refuses %s with AUTH_ACCESS_LOST', async (_case, user) => {
      readRepository.lockActiveOne.mockResolvedValue(user);

      await expect(assertManagesCase.execute({ userId: '1' })).rejects.toMatchObject({
        code: 'AUTH_ACCESS_LOST',
      });
    });
  });
});
