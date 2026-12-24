import { AccountStatusEnum } from '@acme-core/domain/account';

import { UserGetManyCase } from '../user-get-many.case';
import type { IUserReadRepositoryPort, IUserView } from '../../../outbound';

describe('UserGetManyCase', () => {
  let user: IUserView;
  let readRepository: jest.Mocked<IUserReadRepositoryPort>;
  let getManyCase: UserGetManyCase;

  beforeEach(() => {
    user = {
      id: '4',
      email: 'editor@example.com',
      status: AccountStatusEnum.ACTIVE,
      roleIds: ['2', '3'],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn(), findRoles: jest.fn() };
    readRepository.list.mockResolvedValue([[user], 11]);
    getManyCase = new UserGetManyCase(readRepository);
  });

  describe('execute', () => {
    it('answers the page of users with the total', async () => {
      const page = await getManyCase.execute({ page: 2, limit: 10 });

      expect(page).toEqual({ data: [user], count: 1, page: 2, limit: 10, total: 11, pageCount: 2 });
      expect(readRepository.list).toHaveBeenCalledWith({ limit: 10, offset: 10 });
    });
  });
});
