import { UserStatusEnum } from '@acme-libs/kernel';

import { AuthCandidateModel } from '../auth-candidate.model';

describe('AuthCandidateModel', () => {
  describe('assertPasswordStrength', () => {
    it('accepts a password of 12 characters', () => {
      const assert = (): void => AuthCandidateModel.assertPasswordStrength('123456789012');

      expect(assert).not.toThrow();
    });

    it('rejects a password of 11 characters with AUTH_PASSWORD_TOO_WEAK', () => {
      const assert = (): void => AuthCandidateModel.assertPasswordStrength('12345678901');

      expect(assert).toThrow(
        expect.objectContaining({
          code: 'AUTH_PASSWORD_TOO_WEAK',
          message: 'Password must be at least 12 characters',
        }) as Error,
      );
    });
  });

  describe('create', () => {
    it('holds the email trimmed and lowered in case', () => {
      const candidate = AuthCandidateModel.create({
        email: '  Eve@Example.COM ',
        passwordHash: 'hash',
      });

      expect(candidate.toInsertPayload()).toMatchObject({ email: 'eve@example.com' });
    });
  });

  describe('assertEmail', () => {
    it('accepts a well-formed email', () => {
      const candidate = AuthCandidateModel.create({
        email: 'eve@example.com',
        passwordHash: 'hash',
      });

      expect(() => candidate.assertEmail()).not.toThrow();
    });

    it('rejects a malformed email with AUTH_EMAIL_INVALID', () => {
      const candidate = AuthCandidateModel.create({ email: 'eve@', passwordHash: 'hash' });

      expect(() => candidate.assertEmail()).toThrow(
        expect.objectContaining({ code: 'AUTH_EMAIL_INVALID' }) as Error,
      );
    });
  });

  describe('toInsertPayload', () => {
    it('answers an active customer row with no id until it is stored', () => {
      const candidate = AuthCandidateModel.create({
        email: 'eve@example.com',
        passwordHash: 'hash',
      });

      expect(candidate.toInsertPayload()).toEqual({
        email: 'eve@example.com',
        passwordHash: 'hash',
        status: UserStatusEnum.ACTIVE,
      });
    });
  });
});
