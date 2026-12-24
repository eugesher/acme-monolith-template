import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleReassignPermissionsRequestDto } from '../role-reassign-permissions.request.dto';

describe('RoleReassignPermissionsRequestDto', () => {
  it('accepts an empty list', () => {
    const dto = plainToInstance(RoleReassignPermissionsRequestDto, { permissionCodes: [] });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('accepts known permission codes', () => {
    const dto = plainToInstance(RoleReassignPermissionsRequestDto, {
      permissionCodes: ['access:manage', 'ledger:read'],
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['an unknown code', { permissionCodes: ['access:manage', 'does-not:exist'] }, 'isEnum'],
    [
      'more codes than there are',
      {
        permissionCodes: [...Object.values(PermissionCodeEnum), PermissionCodeEnum.LEDGER_READ],
      },
      'arrayMaxSize',
    ],
    ['codes that are not a list', { permissionCodes: 'access:manage' }, 'isArray'],
  ])('rejects %s', (_case, body, constraint) => {
    const dto = plainToInstance(RoleReassignPermissionsRequestDto, body);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('permissionCodes');
    expect(Object.keys(errors[0].constraints ?? {})).toContain(constraint);
  });
});
