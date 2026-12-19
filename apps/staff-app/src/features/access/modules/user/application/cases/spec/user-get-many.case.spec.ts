import { UserStatusEnum } from '@acme-libs/kernel';

import { UserGetManyCase } from '../user-get-many.case';
import type { IUserGetManyRepositoryPort } from '../../../outbound';

describe('UserGetManyCase', () => {
  let repository: jest.Mocked<IUserGetManyRepositoryPort>;
  let getManyCase: UserGetManyCase;

  beforeEach(() => {
    repository = { list: jest.fn(), findUserRoles: jest.fn() };
    getManyCase = new UserGetManyCase(repository);
  });

  describe('execute', () => {
    it('answers a page of users with their role ids', async () => {
      repository.list.mockResolvedValue([
        [
          {
            id: '3',
            email: 'editor@example.com',
            status: UserStatusEnum.ACTIVE,
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
        41,
      ]);
      repository.findUserRoles.mockResolvedValue([{ userId: '3', roleId: '2' }]);

      const page = await getManyCase.execute({ page: 3, limit: 20 });

      expect(page).toEqual({
        data: [
          {
            id: '3',
            email: 'editor@example.com',
            status: 'active',
            roleIds: ['2'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        page: 3,
        limit: 20,
        count: 1,
        pageCount: 3,
        total: 41,
      });
      expect(repository.list).toHaveBeenCalledWith({ limit: 20, offset: 40 });
      expect(repository.findUserRoles).toHaveBeenCalledWith(['3']);
    });

    it('uses the first page of the default size when none is given', async () => {
      repository.list.mockResolvedValue([[], 0]);
      repository.findUserRoles.mockResolvedValue([]);

      const page = await getManyCase.execute({ page: undefined, limit: undefined });

      expect(page).toMatchObject({ data: [], page: 1, total: 0 });
      expect(repository.list).toHaveBeenCalledWith({ limit: 20, offset: 0 });
    });
  });
});
