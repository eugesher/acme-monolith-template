import { PermissionCodeEnum } from '@acme-libs/kernel';

import { AuthCommonSubjectModel } from '../auth-common-subject.model';

describe('AuthCommonSubjectModel', () => {
  describe('reconstitute', () => {
    it('restores the user with its roles in stored order and the distinct codes of their permissions in order', () => {
      const subject = AuthCommonSubjectModel.reconstitute({
        id: 'user-1',
        email: 'viewer@example.com',
        userRoles: [
          {
            role: {
              id: '3',
              name: 'viewer',
              rolePermissions: [
                { code: PermissionCodeEnum.ORDER_READ },
                { code: PermissionCodeEnum.LEDGER_READ },
              ],
            },
          },
          {
            role: {
              id: '10',
              name: 'editor',
              rolePermissions: [{ code: PermissionCodeEnum.LEDGER_READ }],
            },
          },
        ],
      });

      expect(subject).toMatchObject({
        id: 'user-1',
        email: 'viewer@example.com',
        roles: [
          { id: '3', name: 'viewer' },
          { id: '10', name: 'editor' },
        ],
        permissionCodes: ['ledger:read', 'order:read'],
      });
    });

    it('restores a user without roles with no permissions', () => {
      const subject = AuthCommonSubjectModel.reconstitute({
        id: 'user-1',
        email: 'viewer@example.com',
        userRoles: [],
      });

      expect(subject).toMatchObject({ roles: [], permissionCodes: [] });
    });
  });

  describe('toSnapshot', () => {
    it('answers the subject with copies of its roles and permission codes', () => {
      const subject = AuthCommonSubjectModel.reconstitute({
        id: 'user-1',
        email: 'editor@example.com',
        userRoles: [
          {
            role: {
              id: '2',
              name: 'editor',
              rolePermissions: [{ code: PermissionCodeEnum.LEDGER_READ }],
            },
          },
        ],
      });

      expect(subject.toSnapshot()).toEqual({
        id: 'user-1',
        email: 'editor@example.com',
        roles: [{ id: '2', name: 'editor' }],
        permissionCodes: ['ledger:read'],
      });
    });
  });
});
