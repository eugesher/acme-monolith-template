import { UserStatusEnum } from '@acme-libs/kernel';

import { UserDisableModel } from '../user-disable.model';

describe('UserDisableModel', () => {
  let user: UserDisableModel;

  beforeEach(() => {
    user = UserDisableModel.reconstitute({
      id: '3',
      email: 'editor@example.com',
      status: UserStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      userRoles: [{ roleId: '2' }],
    });
  });

  describe('assertNotSelf', () => {
    it('refuses the author of the request with USER_SELF_DISABLE', () => {
      expect(() => UserDisableModel.assertNotSelf('3', '3')).toThrow(
        expect.objectContaining({
          code: 'USER_SELF_DISABLE',
          message: 'You cannot disable yourself',
        }) as Error,
      );
    });

    it('accepts another user', () => {
      expect(() => UserDisableModel.assertNotSelf('3', '1')).not.toThrow();
    });
  });

  describe('disable', () => {
    it('disables an active user', () => {
      expect(user.disable()).toBe(true);
      expect(user.toUpdatePayload()).toEqual({ id: '3', status: 'disabled' });
    });

    it('answers no change for a disabled user', () => {
      user.disable();

      expect(user.disable()).toBe(false);
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the id of the user', () => {
      expect(user.toLoggerPayload()).toEqual({ id: '3' });
    });
  });

  describe('toSnapshot', () => {
    it('answers the user with the new status', () => {
      user.disable();

      expect(user.toSnapshot()).toEqual({
        id: '3',
        email: 'editor@example.com',
        status: 'disabled',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
    });
  });
});
