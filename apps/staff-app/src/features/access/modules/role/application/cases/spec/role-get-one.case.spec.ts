import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleNotFoundException } from '../../../domain';
import { RoleAccessService } from '../../services/role-access.service';
import { RoleGetOneCase } from '../role-get-one.case';
import type { IRoleAccessRepositoryPort } from '../../../outbound';

describe('RoleGetOneCase', () => {
  let repository: jest.Mocked<IRoleAccessRepositoryPort>;
  let getOneCase: RoleGetOneCase;

  beforeEach(() => {
    repository = { findOne: jest.fn() };
    getOneCase = new RoleGetOneCase(new RoleAccessService(repository));
  });

  describe('execute', () => {
    it('answers the role with its permission codes sorted', async () => {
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

      const view = await getOneCase.execute({ roleId: '2' });

      expect(view).toEqual({
        id: '2',
        name: 'editor',
        description: 'Edits the catalog',
        permissionCodes: ['product:read', 'product:write'],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      expect(repository.findOne).toHaveBeenCalledWith('2');
    });

    it('throws ROLE_NOT_FOUND for an unknown role', async () => {
      repository.findOne.mockResolvedValue(null);

      const execute = getOneCase.execute({ roleId: '99' });

      await expect(execute).rejects.toBeInstanceOf(RoleNotFoundException);
    });
  });
});
