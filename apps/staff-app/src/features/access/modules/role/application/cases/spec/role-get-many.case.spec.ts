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
          description: null,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          rolePermissions: [{ code: PermissionCodeEnum.ACCESS_MANAGE }],
        },
        {
          id: '3',
          name: 'viewer',
          description: null,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          rolePermissions: [],
        },
      ]);

      const view = await getManyCase.execute();

      expect(view).toEqual({
        data: [
          {
            id: '1',
            name: 'admin',
            description: null,
            permissionCodes: ['access:manage'],
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '3',
            name: 'viewer',
            description: null,
            permissionCodes: [],
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      });
    });
  });
});
