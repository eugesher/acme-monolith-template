import { AccountStatusEnum } from '@acme-core/domain/account';

import { CustomerAggregate } from '../customer.aggregate';
import type { ICustomerReconstitute } from '../../types';

describe('CustomerAggregate', () => {
  let record: ICustomerReconstitute;

  beforeEach(() => {
    record = {
      id: '105',
      email: 'eve@example.com',
      passwordHash: 'hash',
      status: AccountStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-05T08:00:00.000Z'),
    };
  });

  describe('initCandidate', () => {
    it('answers an active customer with the email trimmed and lowered in case', () => {
      const candidate = CustomerAggregate.initCandidate({
        email: '  Eve@Example.COM ',
        passwordHash: 'hash',
      });

      expect(candidate).toEqual({
        email: 'eve@example.com',
        passwordHash: 'hash',
        status: 'active',
      });
    });

    it('refuses a malformed email with AUTH_EMAIL_INVALID', () => {
      const init = (): unknown =>
        CustomerAggregate.initCandidate({ email: 'eve@', passwordHash: 'hash' });

      expect(init).toThrow(
        expect.objectContaining({
          code: 'AUTH_EMAIL_INVALID',
          message: 'Customer email must be a well-formed address',
        }) as Error,
      );
    });
  });

  describe('reconstitute', () => {
    it('answers the customer as it was stored, the password hash apart from the snapshot', () => {
      const customer = CustomerAggregate.reconstitute(record);

      expect(customer.passwordHash).toBe('hash');
      expect(customer.toSnapshot()).toEqual({
        id: '105',
        email: 'eve@example.com',
        status: 'active',
        createdAt: '2026-01-05T08:00:00.000Z',
      });
    });

    it.each([
      ['email', { email: 'eve@' }],
      ['status', { status: 'Active' as never }],
    ])('refuses a stored %s the rules refuse with a fault of the server', (field, change) => {
      const reconstitute = () => CustomerAggregate.reconstitute({ ...record, ...change });

      expect(reconstitute).toThrow(`Customer 105 is stored with an invalid ${field}`);
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('isActive', () => {
    it.each([
      [AccountStatusEnum.ACTIVE, true],
      [AccountStatusEnum.DISABLED, false],
    ])('for a customer in status %s is %s', (status, isActive) => {
      const customer = CustomerAggregate.reconstitute({ ...record, status });

      expect(customer.isActive).toBe(isActive);
    });
  });
});
