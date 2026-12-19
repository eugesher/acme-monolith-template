import { UserStatusEnum } from '@acme-libs/kernel';

import { UserAccessService } from '../../services/user-access.service';
import { UserGetOneCase } from '../user-get-one.case';
import type { IUserAccessRepositoryPort } from '../../../outbound';

describe('UserGetOneCase', () => {
  let repository: jest.Mocked<IUserAccessRepositoryPort>;
  let getOneCase: UserGetOneCase;

  beforeEach(() => {
    repository = { findOne: jest.fn(), lockOne: jest.fn() };
    getOneCase = new UserGetOneCase(new UserAccessService(repository));
  });

  describe('execute', () => {
    it('answers the user without a lock', async () => {
      repository.findOne.mockResolvedValue({
        id: '3',
        email: 'editor@example.com',
        status: UserStatusEnum.ACTIVE,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-02T00:00:00.000Z'),
        userRoles: [{ roleId: '2' }],
      });

      const view = await getOneCase.execute({ userId: '3' });

      expect(view).toEqual({
        id: '3',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(repository.findOne).toHaveBeenCalledWith('3');
      expect(repository.lockOne).not.toHaveBeenCalled();
    });

    it('rejects an unknown user', async () => {
      repository.findOne.mockResolvedValue(null);

      const getOne = getOneCase.execute({ userId: '99' });

      await expect(getOne).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    });
  });
});
