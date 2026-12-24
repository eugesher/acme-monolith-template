import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleGetPermissionsCase } from '../role-get-permissions.case';
import type { IRoleReadRepositoryPort, IRoleView } from '../../../outbound';

describe('RoleGetPermissionsCase', () => {
  let role: IRoleView;
  let readRepository: jest.Mocked<IRoleReadRepositoryPort>;
  let getPermissionsCase: RoleGetPermissionsCase;

  beforeEach(() => {
    role = {
      id: '2',
      name: 'editor',
      description: null,
      permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn() };
    readRepository.findOne.mockResolvedValue(role);
    getPermissionsCase = new RoleGetPermissionsCase(readRepository);
  });

  describe('execute', () => {
    it('answers the permission codes of the role under data', async () => {
      const view = await getPermissionsCase.execute({ roleId: '2' });

      expect(view).toEqual({ data: ['product:read'] });
      expect(readRepository.findOne).toHaveBeenCalledWith('2');
    });

    it('refuses a role that does not exist with ROLE_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getPermissionsCase.execute({ roleId: '99' })).rejects.toMatchObject({
        code: 'ROLE_NOT_FOUND',
      });
    });
  });
});
