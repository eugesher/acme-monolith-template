import { UserStatusEnum } from '@acme-libs/kernel';

import { UserRegisterModel } from '../user-register.model';

describe('UserRegisterModel', () => {
  let user: UserRegisterModel;

  beforeEach(() => {
    user = UserRegisterModel.reconstitute({
      id: '5',
      email: 'editor@example.com',
      status: UserStatusEnum.ACTIVE,
      userRoles: [{ roleId: '2' }, { roleId: '3' }],
    });
  });

  describe('toSnapshot', () => {
    it('answers the registered user with its status and roles', () => {
      expect(user.toSnapshot()).toEqual({
        id: '5',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2', '3'],
      });
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the id of the registered user', () => {
      expect(user.toLoggerPayload()).toEqual({ id: '5' });
    });
  });
});
