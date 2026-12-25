import { AccountStatusEnum } from '@acme-core/domain/account';

import { UserAggregate } from '../user.aggregate';
import type { IUserReconstitute } from '../../types';

describe('UserAggregate', () => {
  let record: IUserReconstitute;

  beforeEach(() => {
    record = {
      id: '4',
      email: 'editor@example.com',
      status: AccountStatusEnum.ACTIVE,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-02T00:00:00.000Z'),
      roleIds: ['2', '3'],
    };
  });

  describe('initCandidate', () => {
    it('answers an active user with a normalized email and each role once', () => {
      const candidate = UserAggregate.initCandidate({
        email: ' Editor@Example.com ',
        passwordHash: 'hash',
        roleIds: ['3', '2', '3'],
        knownRoleIds: ['2', '3'],
      });

      expect(candidate).toEqual({
        email: 'editor@example.com',
        passwordHash: 'hash',
        status: 'active',
        roleIds: ['3', '2'],
      });
    });

    it('refuses a malformed email with USER_EMAIL_INVALID', () => {
      const init = (): unknown =>
        UserAggregate.initCandidate({
          email: 'editor@',
          passwordHash: 'hash',
          roleIds: [],
          knownRoleIds: [],
        });

      expect(init).toThrow(expect.objectContaining({ code: 'USER_EMAIL_INVALID' }) as Error);
    });

    it('refuses roles that do not exist with USER_ROLE_NOT_FOUND, each once in the order of the request', () => {
      const init = (): unknown =>
        UserAggregate.initCandidate({
          email: 'editor@example.com',
          passwordHash: 'hash',
          roleIds: ['99', '2', '98', '99'],
          knownRoleIds: ['2'],
        });

      expect(init).toThrow(
        expect.objectContaining({
          code: 'USER_ROLE_NOT_FOUND',
          details: { missingRoleIds: ['99', '98'] },
        }) as Error,
      );
    });
  });

  describe('reconstitute', () => {
    it('answers the user as it was stored, with nothing to write', () => {
      const user = UserAggregate.reconstitute(record);

      expect(user.toSnapshot()).toEqual({
        id: '4',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2', '3'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      });
      expect(user.pendingChanges).toEqual({
        status: null,
        addedRoleIds: [],
        removedRoleIds: [],
      });
    });

    it.each([
      ['email', { email: 'editor@' }],
      ['status', { status: 'Active' as never }],
    ])('refuses a stored %s the rules refuse with a fault of the server', (field, change) => {
      const reconstitute = () => UserAggregate.reconstitute({ ...record, ...change });

      expect(reconstitute).toThrow(`User 4 is stored with an invalid ${field}`);
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('disable', () => {
    it('disables an active user', () => {
      const user = UserAggregate.reconstitute(record);

      expect(user.disable('1')).toBe(true);
      expect(user.isActive).toBe(false);
      expect(user.pendingChanges.status).toBe('disabled');
    });

    it('answers false for a user already disabled', () => {
      const user = UserAggregate.reconstitute({ ...record, status: AccountStatusEnum.DISABLED });

      expect(user.disable('1')).toBe(false);
      expect(user.pendingChanges.status).toBeNull();
    });

    it.each([AccountStatusEnum.ACTIVE, AccountStatusEnum.DISABLED])(
      'refuses a user in status %s who disables themselves with USER_SELF_DISABLE',
      (status) => {
        const user = UserAggregate.reconstitute({ ...record, status });

        expect(() => user.disable('4')).toThrow(
          expect.objectContaining({ code: 'USER_SELF_DISABLE' }) as Error,
        );
      },
    );
  });

  describe('enable', () => {
    it('enables a disabled user', () => {
      const user = UserAggregate.reconstitute({ ...record, status: AccountStatusEnum.DISABLED });

      expect(user.enable()).toBe(true);
      expect(user.isActive).toBe(true);
      expect(user.pendingChanges.status).toBe('active');
    });

    it('answers false for an active user', () => {
      const user = UserAggregate.reconstitute(record);

      expect(user.enable()).toBe(false);
      expect(user.pendingChanges.status).toBeNull();
    });
  });

  describe('reassignRoles', () => {
    it('takes the new roles and leaves only the difference to write', () => {
      const user = UserAggregate.reconstitute(record);

      const isReassigned = user.reassignRoles({ roleIds: ['5', '2'], knownRoleIds: ['2', '5'] });

      expect(isReassigned).toBe(true);
      expect(user.pendingChanges).toEqual({
        status: null,
        addedRoleIds: ['5'],
        removedRoleIds: ['3'],
      });
    });

    it('answers false for the same roles and keeps them in the stored order', () => {
      const user = UserAggregate.reconstitute(record);

      const isReassigned = user.reassignRoles({
        roleIds: ['3', '2', '3'],
        knownRoleIds: ['2', '3'],
      });

      expect(isReassigned).toBe(false);
      expect(user.toSnapshot().roleIds).toEqual(['2', '3']);
    });

    it('refuses roles that do not exist and keeps the stored ones', () => {
      const user = UserAggregate.reconstitute(record);
      const reassign = (): boolean =>
        user.reassignRoles({ roleIds: ['2', '99'], knownRoleIds: ['2'] });

      expect(reassign).toThrow(
        expect.objectContaining({
          code: 'USER_ROLE_NOT_FOUND',
          details: { missingRoleIds: ['99'] },
        }) as Error,
      );
      expect(user.toSnapshot().roleIds).toEqual(['2', '3']);
    });
  });
});
