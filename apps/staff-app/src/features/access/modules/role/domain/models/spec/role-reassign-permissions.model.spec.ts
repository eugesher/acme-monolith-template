import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleReassignPermissionsModel } from '../role-reassign-permissions.model';

describe('RoleReassignPermissionsModel', () => {
  let role: RoleReassignPermissionsModel;

  beforeEach(() => {
    role = RoleReassignPermissionsModel.reconstitute({
      id: '2',
      name: 'editor',
      description: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      rolePermissions: [
        { code: PermissionCodeEnum.LEDGER_READ },
        { code: PermissionCodeEnum.ACCESS_MANAGE },
      ],
    });
  });

  describe('reconstitute', () => {
    it('sorts the permission codes of the stored rows', () => {
      expect(role.toSnapshot()).toEqual({
        id: '2',
        name: 'editor',
        description: null,
        permissionCodes: ['access:manage', 'ledger:read'],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    });
  });

  describe('reassignPermissions', () => {
    it('answers the codes to link and to unlink, without duplicates', () => {
      const changes = role.reassignPermissions([
        PermissionCodeEnum.PRODUCT_READ,
        PermissionCodeEnum.ACCESS_MANAGE,
        PermissionCodeEnum.PRODUCT_READ,
      ]);

      expect(changes).toEqual({
        isChanged: true,
        link: { roleId: '2', codes: ['product:read'] },
        unlink: { roleId: '2', codes: ['ledger:read'] },
      });
      expect(role.toSnapshot()).toMatchObject({
        permissionCodes: ['access:manage', 'product:read'],
      });
    });

    it('answers no change for the same codes in another order', () => {
      const changes = role.reassignPermissions([
        PermissionCodeEnum.LEDGER_READ,
        PermissionCodeEnum.ACCESS_MANAGE,
      ]);

      expect(changes).toEqual({
        isChanged: false,
        link: { roleId: '2', codes: [] },
        unlink: { roleId: '2', codes: [] },
      });
    });

    it('clears the codes with an empty list', () => {
      const changes = role.reassignPermissions([]);

      expect(changes).toMatchObject({
        isChanged: true,
        unlink: { codes: ['access:manage', 'ledger:read'] },
      });
      expect(role.toSnapshot()).toMatchObject({ permissionCodes: [] });
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the id of the role and its permissions', () => {
      expect(role.toLoggerPayload()).toEqual({
        id: '2',
        rolePermissions: [{ code: 'access:manage' }, { code: 'ledger:read' }],
      });
    });
  });
});
