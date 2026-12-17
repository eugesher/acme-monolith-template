import { UserCandidateModel } from '../user-candidate.model';

describe('UserCandidateModel', () => {
  let candidate: UserCandidateModel;

  beforeEach(() => {
    candidate = UserCandidateModel.create({
      email: '  Editor@Example.COM ',
      passwordHash: 'hash',
      roleIds: ['2', '2', '3'],
    });
  });

  describe('assertPasswordStrength', () => {
    it('accepts a password of 12 characters', () => {
      const assert = (): void => UserCandidateModel.assertPasswordStrength('123456789012');

      expect(assert).not.toThrow();
    });

    it('rejects a password of 11 characters', () => {
      const assert = (): void => UserCandidateModel.assertPasswordStrength('12345678901');

      expect(assert).toThrow(
        expect.objectContaining({
          code: 'USER_PASSWORD_TOO_WEAK',
          message: 'Password must be at least 12 characters',
        }) as Error,
      );
    });
  });

  describe('create', () => {
    it('holds the email trimmed and lowered in case', () => {
      expect(candidate.toInsertPayload()).toMatchObject({ email: 'editor@example.com' });
    });
  });

  describe('assertEmail', () => {
    it('accepts a well-formed email', () => {
      expect(() => candidate.assertEmail()).not.toThrow();
    });

    it('rejects a malformed email with USER_EMAIL_INVALID', () => {
      const malformed = UserCandidateModel.create({
        email: 'editor@',
        passwordHash: 'hash',
        roleIds: [],
      });

      expect(() => malformed.assertEmail()).toThrow(
        expect.objectContaining({ code: 'USER_EMAIL_INVALID' }) as Error,
      );
    });
  });

  describe('distinctRoleIds', () => {
    it('answers every requested role once', () => {
      expect(candidate.distinctRoleIds).toEqual(['2', '3']);
    });
  });

  describe('assertRoles', () => {
    it('refuses a role that is not stored with USER_ROLE_NOT_FOUND', () => {
      expect(() => candidate.assertRoles([{ id: '2' }])).toThrow(
        expect.objectContaining({
          code: 'USER_ROLE_NOT_FOUND',
          details: { missingRoleIds: ['3'] },
        }) as Error,
      );
    });

    it('accepts roles that are all stored', () => {
      expect(() => candidate.assertRoles([{ id: '3' }, { id: '2' }])).not.toThrow();
    });
  });

  describe('toInsertPayload', () => {
    it('answers an active user row with no id until it is stored', () => {
      expect(candidate.toInsertPayload()).toEqual({
        email: 'editor@example.com',
        passwordHash: 'hash',
        status: 'active',
      });
    });
  });

  describe('createUserRoles', () => {
    it('answers one row of the user per distinct role', () => {
      expect(candidate.createUserRoles('5')).toEqual([
        { userId: '5', roleId: '2' },
        { userId: '5', roleId: '3' },
      ]);
    });
  });
});
