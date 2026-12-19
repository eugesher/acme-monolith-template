import { UserRolesHelper } from '../user-roles.helper';

describe('UserRolesHelper', () => {
  describe('assertRoles', () => {
    it('refuses roles that are not stored and names each of them once', () => {
      const assert = (): void =>
        UserRolesHelper.assertRoles(['2', '99', '98', '99'], [{ id: '2' }]);

      expect(assert).toThrow(
        expect.objectContaining({
          code: 'USER_ROLE_NOT_FOUND',
          details: { missingRoleIds: ['99', '98'] },
        }) as Error,
      );
    });

    it('accepts roles that are all stored', () => {
      const assert = (): void =>
        UserRolesHelper.assertRoles(['2', '3', '2'], [{ id: '3' }, { id: '2' }]);

      expect(assert).not.toThrow();
    });
  });

  describe('toSnapshots', () => {
    it('answers the id and the name of each role in the given order', () => {
      const snapshots = UserRolesHelper.toSnapshots([
        { id: '2', name: 'editor' },
        { id: '10', name: 'auditor' },
      ]);

      expect(snapshots).toEqual([
        { id: '2', name: 'editor' },
        { id: '10', name: 'auditor' },
      ]);
    });
  });
});
