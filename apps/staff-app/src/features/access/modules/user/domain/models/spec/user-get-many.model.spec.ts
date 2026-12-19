import { UserStatusEnum } from '@acme-libs/kernel';

import { UserGetManyModel } from '../user-get-many.model';

describe('UserGetManyModel', () => {
  describe('toViewData', () => {
    it('answers each user with only its own role ids', () => {
      const data = UserGetManyModel.toViewData({
        users: [
          {
            id: '4',
            email: 'viewer@example.com',
            status: UserStatusEnum.DISABLED,
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-01T00:00:00.000Z'),
          },
          {
            id: '3',
            email: 'editor@example.com',
            status: UserStatusEnum.ACTIVE,
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
        userRoles: [
          { userId: '3', roleId: '2' },
          { userId: '3', roleId: '3' },
        ],
      });

      expect(data).toEqual([
        {
          id: '4',
          email: 'viewer@example.com',
          status: 'disabled',
          roleIds: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: '3',
          email: 'editor@example.com',
          status: 'active',
          roleIds: ['2', '3'],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ]);
    });

    it('answers an empty list for no users', () => {
      expect(UserGetManyModel.toViewData({ users: [], userRoles: [] })).toEqual([]);
    });
  });
});
