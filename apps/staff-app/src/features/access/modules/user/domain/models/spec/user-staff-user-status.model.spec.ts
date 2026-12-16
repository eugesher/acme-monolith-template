import { IdentityExceptionCodeEnum, UserStatusEnum } from '@acme-libs/kernel';

import { UserStaffUserStatusModel } from '../user-staff-user-status.model';

describe('UserStaffUserStatusModel', () => {
  let user: UserStaffUserStatusModel;

  beforeEach(() => {
    user = UserStaffUserStatusModel.create({ userId: '3', status: UserStatusEnum.DISABLED });
  });

  describe('assertNotSelf', () => {
    it('refuses the author of the request with AUTH_SELF_DISABLE', () => {
      expect(() => user.assertNotSelf('3')).toThrow(
        expect.objectContaining({
          code: IdentityExceptionCodeEnum.AUTH_SELF_DISABLE,
          message: 'You cannot disable yourself',
        }) as Error,
      );
    });

    it('accepts another user', () => {
      expect(() => user.assertNotSelf('1')).not.toThrow();
    });
  });

  describe('toUpdatePayload', () => {
    it('answers the user with the status to store', () => {
      expect(user.toUpdatePayload()).toEqual({ id: '3', status: 'disabled' });
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the id of the user', () => {
      expect(user.toLoggerPayload()).toEqual({ id: '3' });
    });
  });

  describe('toSnapshot', () => {
    it('answers the user with the new status', () => {
      expect(user.toSnapshot()).toEqual({ id: '3', status: 'disabled' });
    });
  });
});
