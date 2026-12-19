import { UserStatusEnum } from '@acme-libs/kernel';

import { UserEnableModel } from '../../../domain';
import { UserAccessService } from '../user-access.service';
import type { IUserAccessRecord, IUserAccessRepositoryPort } from '../../../outbound';

describe('UserAccessService', () => {
  const userRecord: IUserAccessRecord = {
    id: '3',
    email: 'editor@example.com',
    status: UserStatusEnum.ACTIVE,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    userRoles: [{ roleId: '2' }],
  };
  let repository: jest.Mocked<IUserAccessRepositoryPort>;
  let service: UserAccessService;

  beforeEach(() => {
    repository = { findOne: jest.fn(), lockOne: jest.fn() };
    repository.findOne.mockResolvedValue(userRecord);
    repository.lockOne.mockResolvedValue(userRecord);
    service = new UserAccessService(repository);
  });

  describe('load', () => {
    it('answers the user of the id without a lock', async () => {
      const user = await service.load({ userId: '3' }, UserEnableModel.reconstitute);

      expect(user.id).toBe('3');
      expect(repository.findOne).toHaveBeenCalledWith('3');
      expect(repository.lockOne).not.toHaveBeenCalled();
    });

    it('refuses a missing user with USER_NOT_FOUND', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(
        service.load({ userId: '99' }, UserEnableModel.reconstitute),
      ).rejects.toMatchObject({ code: 'USER_NOT_FOUND', message: 'User 99 was not found' });
    });
  });

  describe('assertExists', () => {
    it('accepts a stored user', async () => {
      await expect(service.assertExists({ userId: '3' })).resolves.toBeUndefined();
      expect(repository.findOne).toHaveBeenCalledWith('3');
    });

    it('refuses a missing user with USER_NOT_FOUND', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(service.assertExists({ userId: '99' })).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
      });
    });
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
