import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleAggregate } from '../role.aggregate';
import type { IRoleReconstitute } from '../../types';

describe('RoleAggregate', () => {
  let record: IRoleReconstitute;

  beforeEach(() => {
    record = {
      id: '2',
      name: 'editor',
      description: 'Edits the catalog',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      permissionCodes: [PermissionCodeEnum.PRODUCT_WRITE, PermissionCodeEnum.PRODUCT_READ],
    };
  });

  describe('initCandidate', () => {
    it('answers the name trimmed, no description and each permission code once', () => {
      const candidate = RoleAggregate.initCandidate({
        name: ' auditor ',
        description: undefined,
        permissionCodes: [PermissionCodeEnum.LEDGER_READ, PermissionCodeEnum.LEDGER_READ],
      });

      expect(candidate).toEqual({
        name: 'auditor',
        description: null,
        permissionCodes: ['ledger:read'],
      });
    });

    it.each([
      ['a name of 64 characters', 'n'.repeat(64)],
      ['a name of 64 characters outside the basic plane', '🔑'.repeat(64)],
    ])('accepts %s', (_case, name) => {
      const candidate = RoleAggregate.initCandidate({
        name,
        description: undefined,
        permissionCodes: [],
      });

      expect(candidate.name).toBe(name);
    });

    it.each([
      ['a blank name', '  '],
      ['a name of 65 characters', 'n'.repeat(65)],
      ['a name of 65 characters outside the basic plane', '🔑'.repeat(65)],
    ])('refuses %s with ROLE_NAME_INVALID', (_case, name) => {
      const init = (): unknown =>
        RoleAggregate.initCandidate({ name, description: undefined, permissionCodes: [] });

      expect(init).toThrow(expect.objectContaining({ code: 'ROLE_NAME_INVALID' }) as Error);
    });

    it('keeps a description of 255 characters outside the basic plane', () => {
      const description = '🔑'.repeat(255);

      const candidate = RoleAggregate.initCandidate({
        name: 'auditor',
        description,
        permissionCodes: [],
      });

      expect(candidate.description).toBe(description);
    });

    it('refuses a description of 256 characters, which the request never lets through', () => {
      const init = (): unknown =>
        RoleAggregate.initCandidate({
          name: 'auditor',
          description: 'd'.repeat(256),
          permissionCodes: [],
        });

      expect(init).toThrow('Role.description must be at most 255 characters');
    });
  });

  describe('reconstitute', () => {
    it('answers the role as it was stored, its permission codes sorted, with nothing to write', () => {
      const role = RoleAggregate.reconstitute(record);

      expect(role.toSnapshot()).toEqual({
        id: '2',
        name: 'editor',
        description: 'Edits the catalog',
        permissionCodes: ['product:read', 'product:write'],
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      expect(role.pendingChanges).toEqual({ addedCodes: [], removedCodes: [] });
    });

    it('answers a role stored without a description', () => {
      const role = RoleAggregate.reconstitute({ ...record, description: null });

      expect(role.toSnapshot().description).toBeNull();
    });

    it.each([
      ['name', { name: ' ' }],
      ['description', { description: 'd'.repeat(256) }],
    ])('refuses a stored %s the rules refuse with a fault of the server', (field, change) => {
      const reconstitute = () => RoleAggregate.reconstitute({ ...record, ...change });

      expect(reconstitute).toThrow(`Role 2 is stored with an invalid ${field}`);
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('reassignPermissions', () => {
    it('takes the new codes and leaves only the difference to write', () => {
      const role = RoleAggregate.reconstitute(record);

      const isReassigned = role.reassignPermissions([
        PermissionCodeEnum.PRODUCT_READ,
        PermissionCodeEnum.LEDGER_READ,
        PermissionCodeEnum.LEDGER_READ,
      ]);

      expect(isReassigned).toBe(true);
      expect(role.toSnapshot().permissionCodes).toEqual(['ledger:read', 'product:read']);
      expect(role.pendingChanges).toEqual({
        addedCodes: ['ledger:read'],
        removedCodes: ['product:write'],
      });
    });

    it('answers false and changes nothing for the same codes in another order', () => {
      const role = RoleAggregate.reconstitute(record);

      const isReassigned = role.reassignPermissions([
        PermissionCodeEnum.PRODUCT_WRITE,
        PermissionCodeEnum.PRODUCT_READ,
        PermissionCodeEnum.PRODUCT_WRITE,
      ]);

      expect(isReassigned).toBe(false);
      expect(role.pendingChanges).toEqual({ addedCodes: [], removedCodes: [] });
    });

    it('clears the codes for an empty list', () => {
      const role = RoleAggregate.reconstitute(record);

      const isReassigned = role.reassignPermissions([]);

      expect(isReassigned).toBe(true);
      expect(role.pendingChanges).toEqual({
        addedCodes: [],
        removedCodes: ['product:read', 'product:write'],
      });
    });
  });
});
