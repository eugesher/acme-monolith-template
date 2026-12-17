import { UserStatusEnum } from '@acme-libs/kernel';

import { UserEnableModel } from '../user-enable.model';

describe('UserEnableModel', () => {
  let user: UserEnableModel;

  beforeEach(() => {
    user = UserEnableModel.reconstitute({
      id: '3',
      email: 'editor@example.com',
      status: UserStatusEnum.DISABLED,
      userRoles: [],
    });
  });

  describe('enable', () => {
    it('enables a disabled user', () => {
      expect(user.enable()).toBe(true);
      expect(user.toUpdatePayload()).toEqual({ id: '3', status: 'active' });
    });

    it('answers no change for an active user', () => {
      user.enable();

      expect(user.enable()).toBe(false);
    });
  });
});
