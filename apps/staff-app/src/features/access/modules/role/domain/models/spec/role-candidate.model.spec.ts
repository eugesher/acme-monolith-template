import { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleCandidateModel } from '../role-candidate.model';

describe('RoleCandidateModel', () => {
  describe('create', () => {
    it.each([
      ['an empty name', ''],
      ['a blank name', '   '],
      ['a name longer than 64', 'a'.repeat(65)],
    ])('refuses %s with ROLE_NAME_INVALID', (_case, name) => {
      const create = (): RoleCandidateModel =>
        RoleCandidateModel.create({ name, permissionCodes: [] });

      expect(create).toThrow(
        expect.objectContaining({
          code: 'ROLE_NAME_INVALID',
          message: 'Role.name must be a non-empty string of at most 64 characters',
        }) as Error,
      );
    });

    it('accepts a name of 64 characters', () => {
      const name = 'a'.repeat(64);
      const candidate = RoleCandidateModel.create({ name, permissionCodes: [] });

      expect(candidate.toInsertPayload()).toEqual({ name });
    });
  });

  describe('toInsertPayload', () => {
    it('answers the role row to insert with the name trimmed', () => {
      const candidate = RoleCandidateModel.create({ name: ' auditor ', permissionCodes: [] });

      expect(candidate.toInsertPayload()).toEqual({ name: 'auditor' });
    });
  });

  describe('createRolePermissions', () => {
    it('answers one row of the role per permission code, without duplicates', () => {
      const candidate = RoleCandidateModel.create({
        name: 'auditor',
        permissionCodes: [PermissionCodeEnum.LEDGER_READ, PermissionCodeEnum.LEDGER_READ],
      });

      expect(candidate.createRolePermissions('7')).toEqual([{ roleId: '7', code: 'ledger:read' }]);
    });
  });
});
