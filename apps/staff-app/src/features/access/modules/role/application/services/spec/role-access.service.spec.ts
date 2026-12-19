import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleNotFoundException } from '../../../domain';
import { RoleAccessService } from '../role-access.service';
import type { IRoleAccessRepositoryPort } from '../../../outbound';

describe('RoleAccessService', () => {
  let repository: jest.Mocked<IRoleAccessRepositoryPort>;
  let accessService: RoleAccessService;

  beforeEach(() => {
    repository = { findOne: jest.fn() };
    accessService = new RoleAccessService(repository);
  });

  describe('load', () => {
    it('answers the role the reconstitute builds from the stored row', async () => {
      const record = {
        id: '2',
        name: 'editor',
        description: 'Edits the catalog',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        rolePermissions: [
          { code: PermissionCodeEnum.PRODUCT_WRITE },
          { code: PermissionCodeEnum.PRODUCT_READ },
        ],
      };
      repository.findOne.mockResolvedValue(record);
      const reconstitute = jest.fn<string, [unknown]>().mockReturnValue('role');

      const role = await accessService.load({ roleId: '2' }, reconstitute);

      expect(role).toBe('role');
      expect(repository.findOne).toHaveBeenCalledWith('2');
      expect(reconstitute).toHaveBeenCalledWith(record);
    });

    it('throws ROLE_NOT_FOUND for an unknown role', async () => {
      repository.findOne.mockResolvedValue(null);

      const load = accessService.load({ roleId: '99' }, jest.fn());

      await expect(load).rejects.toBeInstanceOf(RoleNotFoundException);
    });
  });
});
