import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleCreateModel } from '../role-create.model';

describe('RoleCreateModel', () => {
  let role: RoleCreateModel;

  beforeEach(() => {
    role = RoleCreateModel.reconstitute({
      id: '7',
      name: 'auditor',
      description: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      rolePermissions: [
        { code: PermissionCodeEnum.ORDER_READ },
        { code: PermissionCodeEnum.LEDGER_READ },
      ],
    });
  });

  describe('toSnapshot', () => {
    it('answers the created role with its name and permission codes sorted', () => {
      expect(role.toSnapshot()).toEqual({
        id: '7',
        name: 'auditor',
        description: null,
        permissionCodes: ['ledger:read', 'order:read'],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    });
  });

  describe('toLoggerPayload', () => {
    it('answers the id of the created role', () => {
      expect(role.toLoggerPayload()).toEqual({ id: '7' });
    });
  });
});
