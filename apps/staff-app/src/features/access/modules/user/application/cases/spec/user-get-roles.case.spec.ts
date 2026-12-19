import { UserStatusEnum } from '@acme-libs/kernel';

import { UserAccessService } from '../../services/user-access.service';
import { UserGetRolesCase } from '../user-get-roles.case';
import type { IUserAccessRepositoryPort, IUserGetRolesRepositoryPort } from '../../../outbound';

describe('UserGetRolesCase', () => {
  let accessRepository: jest.Mocked<IUserAccessRepositoryPort>;
  let repository: jest.Mocked<IUserGetRolesRepositoryPort>;
  let getRolesCase: UserGetRolesCase;

  beforeEach(() => {
    accessRepository = { findOne: jest.fn(), lockOne: jest.fn() };
    accessRepository.findOne.mockResolvedValue({
      id: '3',
      email: 'editor@example.com',
      status: UserStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      userRoles: [{ roleId: '2' }],
    });
    repository = { findRoles: jest.fn() };
    getRolesCase = new UserGetRolesCase(new UserAccessService(accessRepository), repository);
  });

  describe('execute', () => {
    it('answers the roles of the user in data', async () => {
      repository.findRoles.mockResolvedValue([
        { id: '1', name: 'admin' },
        { id: '2', name: 'editor' },
      ]);

      const view = await getRolesCase.execute({ userId: '3' });

      expect(view).toEqual({
        data: [
          { id: '1', name: 'admin' },
          { id: '2', name: 'editor' },
        ],
      });
      expect(repository.findRoles).toHaveBeenCalledWith('3');
    });

    it('rejects an unknown user and reads no roles', async () => {
      accessRepository.findOne.mockResolvedValue(null);

      const getRoles = getRolesCase.execute({ userId: '99' });

      await expect(getRoles).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
      expect(repository.findRoles).not.toHaveBeenCalled();
    });
  });
});
