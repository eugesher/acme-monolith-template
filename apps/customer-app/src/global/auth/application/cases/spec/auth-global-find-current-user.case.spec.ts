import { AuthGlobalFindCurrentUserCase } from '../auth-global-find-current-user.case';
import type { IAuthGlobalCredentialsPort, IAuthGlobalReadRepositoryPort } from '../../../outbound';

describe('AuthGlobalFindCurrentUserCase', () => {
  let readRepository: jest.Mocked<IAuthGlobalReadRepositoryPort>;
  let credentials: jest.Mocked<IAuthGlobalCredentialsPort>;
  let findCurrentUserCase: AuthGlobalFindCurrentUserCase;

  beforeEach(() => {
    readRepository = { findActiveOne: jest.fn() };
    readRepository.findActiveOne.mockResolvedValue({
      id: 'customer-1',
      email: 'ann@example.com',
    });
    credentials = { verifyAccessToken: jest.fn() };
    credentials.verifyAccessToken.mockResolvedValue('customer-1');
    findCurrentUserCase = new AuthGlobalFindCurrentUserCase(readRepository, credentials);
  });

  describe('execute', () => {
    it('answers the id and the email of the active customer the token names', async () => {
      const customer = await findCurrentUserCase.execute({ token: 'access-token' });

      expect(customer).toEqual({ id: 'customer-1', email: 'ann@example.com' });
      expect(credentials.verifyAccessToken).toHaveBeenCalledWith('access-token');
      expect(readRepository.findActiveOne).toHaveBeenCalledWith('customer-1');
    });

    it('answers no customer for a token that does not verify, without reading the customer', async () => {
      credentials.verifyAccessToken.mockResolvedValue(null);

      const customer = await findCurrentUserCase.execute({ token: 'access-token' });

      expect(customer).toBeNull();
      expect(readRepository.findActiveOne).not.toHaveBeenCalled();
    });

    it('answers no customer when no active customer matches', async () => {
      readRepository.findActiveOne.mockResolvedValue(null);

      const customer = await findCurrentUserCase.execute({ token: 'access-token' });

      expect(customer).toBeNull();
    });
  });
});
