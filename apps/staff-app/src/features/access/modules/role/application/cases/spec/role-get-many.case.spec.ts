import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleGetManyCase } from '../role-get-many.case';
import type { IRoleReadRepositoryPort, IRoleView } from '../../../outbound';

describe('RoleGetManyCase', () => {
  let role: IRoleView;
  let readRepository: jest.Mocked<IRoleReadRepositoryPort>;
  let getManyCase: RoleGetManyCase;

  beforeEach(() => {
    role = {
      id: '2',
      name: 'editor',
      description: null,
      permissionCodes: [PermissionCodeEnum.PRODUCT_READ],
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn() };
    getManyCase = new RoleGetManyCase(readRepository);
  });

  describe('execute', () => {
    it.each([
      ['every role', 1],
      ['an empty list', 0],
    ])('answers %s under data', async (_case, count) => {
      const roles = [role].slice(0, count);

      readRepository.list.mockResolvedValue(roles);

      await expect(getManyCase.execute()).resolves.toEqual({ data: roles });
    });
  });
});
