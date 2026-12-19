import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleGetManyModel } from '../role-get-many.model';

describe('RoleGetManyModel', () => {
  describe('toViewData', () => {
    it('answers the snapshot of every listed role with its permission codes sorted', () => {
      const data = RoleGetManyModel.toViewData([
        {
          id: '1',
          name: 'admin',
          description: null,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          rolePermissions: [
            { code: PermissionCodeEnum.LEDGER_READ },
            { code: PermissionCodeEnum.ACCESS_MANAGE },
          ],
        },
      ]);

      expect(data).toEqual([
        {
          id: '1',
          name: 'admin',
          description: null,
          permissionCodes: ['access:manage', 'ledger:read'],
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ]);
    });

    it('answers no snapshots for no records', () => {
      expect(RoleGetManyModel.toViewData([])).toEqual([]);
    });
  });
});
