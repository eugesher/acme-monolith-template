import { PermissionCodeEnum } from '@acme-libs/kernel';

import { PermissionGetManyCase } from '../permission-get-many.case';

describe('PermissionGetManyCase', () => {
  describe('execute', () => {
    it('answers every code of the enum', () => {
      const view = new PermissionGetManyCase().execute();

      expect(view.data).toEqual(Object.values(PermissionCodeEnum));
      expect(view.data).toContain('access:manage');
    });
  });
});
