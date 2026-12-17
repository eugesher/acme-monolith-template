import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleGetManyCase } from '../role-get-many.case';
import type { IRoleGetManyRepositoryPort } from '../../../outbound';

describe('RoleGetManyCase', () => {
  let repository: jest.Mocked<IRoleGetManyRepositoryPort>;
  let getManyCase: RoleGetManyCase;

  beforeEach(() => {
    repository = { list: jest.fn() };
    getManyCase = new RoleGetManyCase(repository);
  });

  describe('execute', () => {
    it('answers every role with its permission codes', async () => {
      repository.list.mockResolvedValue([
        {
          id: '1',
          name: 'admin',
          rolePermissions: [{ code: PermissionCodeEnum.ACCESS_MANAGE }],
        },
        { id: '3', name: 'viewer', rolePermissions: [] },
      ]);

      const view = await getManyCase.execute();

      expect(view).toEqual({
        data: [
          { id: '1', name: 'admin', permissionCodes: ['access:manage'] },
          { id: '3', name: 'viewer', permissionCodes: [] },
        ],
      });
    });
  });
});
