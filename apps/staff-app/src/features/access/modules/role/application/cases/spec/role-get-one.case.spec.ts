import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleGetOneCase } from '../role-get-one.case';
import type { IRoleReadRepositoryPort, IRoleView } from '../../../outbound';

describe('RoleGetOneCase', () => {
  let role: IRoleView;
  let readRepository: jest.Mocked<IRoleReadRepositoryPort>;
  let getOneCase: RoleGetOneCase;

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
    getOneCase = new RoleGetOneCase(readRepository);
  });

  describe('execute', () => {
    it('answers the role', async () => {
      const view = await getOneCase.execute({ roleId: '2' });

      expect(view).toEqual(role);
      expect(readRepository.findOne).toHaveBeenCalledWith('2');
    });

    it('refuses a role that does not exist with ROLE_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ roleId: '99' })).rejects.toMatchObject({
        code: 'ROLE_NOT_FOUND',
      });
    });
  });
});
