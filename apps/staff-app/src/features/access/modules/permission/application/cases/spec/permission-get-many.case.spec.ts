import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { PermissionGetManyCase } from '../permission-get-many.case';

describe('PermissionGetManyCase', () => {
  describe('execute', () => {
    it('answers every code of the enum, sorted by code', () => {
      const view = new PermissionGetManyCase().execute();

      expect(view.data).toEqual(Object.values(PermissionCodeEnum).sort());
      expect(view.data[0]).toBe('access:manage');
      expect(view.data).toContain('access:manage');
    });
  });
});
