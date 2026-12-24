import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { AuthAccessPolicy } from '../auth-access.policy';

describe('AuthAccessPolicy', () => {
  describe('permissionCodesOf', () => {
    it('answers the codes of every role, each once, sorted', () => {
      const codes = AuthAccessPolicy.permissionCodesOf([
        { permissionCodes: [PermissionCodeEnum.PRODUCT_WRITE, PermissionCodeEnum.PRODUCT_READ] },
        { permissionCodes: [PermissionCodeEnum.LEDGER_READ, PermissionCodeEnum.PRODUCT_READ] },
      ]);

      expect(codes).toEqual(['ledger:read', 'product:read', 'product:write']);
    });

    it('answers no codes without roles', () => {
      expect(AuthAccessPolicy.permissionCodesOf([])).toEqual([]);
    });
  });

  describe('assertManages', () => {
    it('accepts roles of which one manages access', () => {
      const assert = (): void =>
        AuthAccessPolicy.assertManages([
          { permissionCodes: [PermissionCodeEnum.PRODUCT_READ] },
          { permissionCodes: [PermissionCodeEnum.ACCESS_MANAGE] },
        ]);

      expect(assert).not.toThrow();
    });

    it.each([
      ['no role', []],
      ['roles that do not manage access', [{ permissionCodes: [PermissionCodeEnum.PRODUCT_READ] }]],
    ])('refuses %s with AUTH_ACCESS_LOST', (_case, roles) => {
      const assert = (): void => AuthAccessPolicy.assertManages(roles);

      expect(assert).toThrow(expect.objectContaining({ code: 'AUTH_ACCESS_LOST' }) as Error);
    });
  });
});
