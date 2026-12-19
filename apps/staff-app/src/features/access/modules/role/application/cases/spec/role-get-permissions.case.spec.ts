import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleNotFoundException } from '../../../domain';
import { RoleAccessService } from '../../services/role-access.service';
import { RoleGetPermissionsCase } from '../role-get-permissions.case';
import type { IRoleAccessRepositoryPort } from '../../../outbound';

describe('RoleGetPermissionsCase', () => {
  let repository: jest.Mocked<IRoleAccessRepositoryPort>;
  let getPermissionsCase: RoleGetPermissionsCase;

  beforeEach(() => {
    repository = { findOne: jest.fn() };
    getPermissionsCase = new RoleGetPermissionsCase(new RoleAccessService(repository));
  });

  describe('execute', () => {
    it('answers the permission codes of the role sorted, in data', async () => {
      repository.findOne.mockResolvedValue({
        id: '2',
        name: 'editor',
        description: 'Edits the catalog',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        rolePermissions: [
          { code: PermissionCodeEnum.PRODUCT_WRITE },
          { code: PermissionCodeEnum.PRODUCT_READ },
        ],
      });

      const view = await getPermissionsCase.execute({ roleId: '2' });

      expect(view).toEqual({ data: ['product:read', 'product:write'] });
      expect(repository.findOne).toHaveBeenCalledWith('2');
    });

    it('throws ROLE_NOT_FOUND for an unknown role', async () => {
      repository.findOne.mockResolvedValue(null);

      const execute = getPermissionsCase.execute({ roleId: '99' });

      await expect(execute).rejects.toBeInstanceOf(RoleNotFoundException);
    });
  });
});
