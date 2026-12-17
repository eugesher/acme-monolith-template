import { UserStatusEnum } from '@acme-libs/kernel';

import { UserEnableModel } from '../../../domain';
import { UserAccessService } from '../user-access.service';
import type { IUserAccessRepositoryPort } from '../../../outbound';

describe('UserAccessService', () => {
  let repository: jest.Mocked<IUserAccessRepositoryPort>;
  let service: UserAccessService;

  beforeEach(() => {
    repository = { lockOne: jest.fn() };
    repository.lockOne.mockResolvedValue({
      id: '3',
      email: 'editor@example.com',
      status: UserStatusEnum.ACTIVE,
      userRoles: [{ roleId: '2' }],
    });
    service = new UserAccessService(repository);
  });

  describe('lock', () => {
    it('answers the locked user of the id', async () => {
      const user = await service.lock({ userId: '3' }, UserEnableModel.reconstitute);

      expect(user.id).toBe('3');
      expect(repository.lockOne).toHaveBeenCalledWith('3');
    });

    it('refuses a missing user with USER_NOT_FOUND', async () => {
      repository.lockOne.mockResolvedValue(null);

      await expect(
        service.lock({ userId: '99' }, UserEnableModel.reconstitute),
      ).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
        message: 'User 99 was not found',
      });
    });
  });
});
