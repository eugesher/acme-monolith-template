import { AccountStatusEnum } from '@acme-core/domain/account';

import { UserGetRolesCase } from '../user-get-roles.case';
import type { IUserReadRepositoryPort } from '../../../outbound';

describe('UserGetRolesCase', () => {
  let readRepository: jest.Mocked<IUserReadRepositoryPort>;
  let getRolesCase: UserGetRolesCase;

  beforeEach(() => {
    readRepository = { list: jest.fn(), findOne: jest.fn(), findRoles: jest.fn() };
    readRepository.findOne.mockResolvedValue({
      id: '4',
      email: 'editor@example.com',
      status: AccountStatusEnum.ACTIVE,
      roleIds: ['2', '3'],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    readRepository.findRoles.mockResolvedValue([
      { id: '2', name: 'editor' },
      { id: '3', name: 'viewer' },
    ]);
    getRolesCase = new UserGetRolesCase(readRepository);
  });

  describe('execute', () => {
    it('answers the roles of the user under data', async () => {
      const view = await getRolesCase.execute({ userId: '4' });

      expect(view).toEqual({
        data: [
          { id: '2', name: 'editor' },
          { id: '3', name: 'viewer' },
        ],
      });
      expect(readRepository.findRoles).toHaveBeenCalledWith(['2', '3']);
    });

    it('refuses a user that does not exist with USER_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getRolesCase.execute({ userId: '99' })).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
      });
      expect(readRepository.findRoles).not.toHaveBeenCalled();
    });
  });
});
