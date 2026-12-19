import { UserStatusEnum } from '@acme-libs/kernel';

import { UserGetOneModel } from '../user-get-one.model';

describe('UserGetOneModel', () => {
  describe('toSnapshot', () => {
    it('answers the user with its roles and timestamps', () => {
      const user = UserGetOneModel.reconstitute({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        userRoles: [{ roleId: '2' }],
      });

      expect(user.toSnapshot()).toEqual({
        id: '3',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
    });
  });
});
