import { AccountStatusEnum } from '@acme-core/domain/account';

import { UserGetOneCase } from '../user-get-one.case';
import type { IUserReadRepositoryPort, IUserView } from '../../../outbound';

describe('UserGetOneCase', () => {
  let user: IUserView;
  let readRepository: jest.Mocked<IUserReadRepositoryPort>;
  let getOneCase: UserGetOneCase;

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
    readRepository.findOne.mockResolvedValue(user);
    getOneCase = new UserGetOneCase(readRepository);
  });

  describe('execute', () => {
    it('answers the user', async () => {
      const view = await getOneCase.execute({ userId: '4' });

      expect(view).toEqual(user);
      expect(readRepository.findOne).toHaveBeenCalledWith('4');
    });

    it('refuses a user that does not exist with USER_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ userId: '99' })).rejects.toMatchObject({
        code: 'USER_NOT_FOUND',
      });
    });
  });
});
