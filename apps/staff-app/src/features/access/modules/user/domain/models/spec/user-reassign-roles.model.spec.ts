import { UserStatusEnum } from '@acme-libs/kernel';

import { UserReassignRolesModel } from '../user-reassign-roles.model';

describe('UserReassignRolesModel', () => {
  let user: UserReassignRolesModel;

  beforeEach(() => {
    user = UserReassignRolesModel.reconstitute({
      id: '3',
      email: 'editor@example.com',
      status: UserStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      userRoles: [{ roleId: '1' }, { roleId: '2' }],
    });
  });

  describe('toRoleSnapshots', () => {
    it('answers the id and the name of each role', () => {
      const snapshots = UserReassignRolesModel.toRoleSnapshots([{ id: '2', name: 'editor' }]);

      expect(snapshots).toEqual([{ id: '2', name: 'editor' }]);
    });
  });

  describe('assertRoles', () => {
    it('refuses a role that is not stored with USER_ROLE_NOT_FOUND', () => {
      expect(() => UserReassignRolesModel.assertRoles(['2', '3'], [{ id: '2' }])).toThrow(
        expect.objectContaining({
          code: 'USER_ROLE_NOT_FOUND',
          details: { missingRoleIds: ['3'] },
        }) as Error,
      );
    });

    it('accepts roles that are all stored', () => {
      expect(() =>
        UserReassignRolesModel.assertRoles(['2', '3'], [{ id: '3' }, { id: '2' }]),
      ).not.toThrow();
    });
  });

  describe('reassignRoles', () => {
    it('answers the roles to link and to unlink', () => {
      const changes = user.reassignRoles([{ id: '2' }, { id: '4' }]);

      expect(changes).toEqual({
        isChanged: true,
        link: { userId: '3', roleIds: ['4'] },
        unlink: { userId: '3', roleIds: ['1'] },
      });
      expect(user.toSnapshot()).toMatchObject({ roleIds: ['2', '4'] });
    });

    it('answers no change for the roles the user holds', () => {
      const changes = user.reassignRoles([{ id: '1' }, { id: '2' }]);

      expect(changes).toEqual({
        isChanged: false,
        link: { userId: '3', roleIds: [] },
        unlink: { userId: '3', roleIds: [] },
      });
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the user and the roles it holds', () => {
      expect(user.toLoggerPayload()).toEqual({
        id: '3',
        userRoles: [{ roleId: '1' }, { roleId: '2' }],
      });
    });
  });
});
