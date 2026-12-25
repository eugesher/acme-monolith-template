import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import { RoleCreateRequestDto } from '../role-create.request.dto';

describe('RoleCreateRequestDto', () => {
  it.each([
    ['known permission codes', ['ledger:read', 'order:read']],
    ['an empty list', []],
  ])('accepts a name with %s', (_case, permissionCodes) => {
    const dto = plainToInstance(RoleCreateRequestDto, { name: 'auditor', permissionCodes });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['a missing list', { name: 'auditor' }, 'permissionCodes', 'isArray'],
    [
      'an unknown code',
      { name: 'auditor', permissionCodes: ['no:code'] },
      'permissionCodes',
      'isEnum',
    ],
    [
      'more codes than there are',
      {
        name: 'auditor',
        permissionCodes: [...Object.values(PermissionCodeEnum), PermissionCodeEnum.LEDGER_READ],
      },
      'permissionCodes',
      'arrayMaxSize',
    ],
    ['a missing name', { permissionCodes: [] }, 'name', 'isString'],
    ['an empty name', { name: '', permissionCodes: [] }, 'name', 'minLength'],
    ['a name longer than 64', { name: 'a'.repeat(65), permissionCodes: [] }, 'name', 'maxLength'],
    ['a blank name', { name: '   ', permissionCodes: [] }, 'name', 'minLength'],
    [
      'a blank description',
      { name: 'auditor', description: '  ', permissionCodes: [] },
      'description',
      'minLength',
    ],
    [
      'a number as the description',
      { name: 'auditor', description: 7, permissionCodes: [] },
      'description',
      'isString',
    ],
    [
      'a description longer than 255',
      { name: 'auditor', description: 'a'.repeat(256), permissionCodes: [] },
      'description',
      'maxLength',
    ],
  ])('rejects %s', (_case, body, property, constraint) => {
    const dto = plainToInstance(RoleCreateRequestDto, body);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toContain(constraint);
  });

  it('counts characters, not code units', () => {
    const dto = plainToInstance(RoleCreateRequestDto, {
      name: '😀'.repeat(64),
      description: '😀'.repeat(255),
      permissionCodes: [],
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('trims the name and the description', () => {
    const dto = plainToInstance(RoleCreateRequestDto, {
      name: ' auditor ',
      description: ' Reads the ledger ',
      permissionCodes: [],
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toMatchObject({ name: 'auditor', description: 'Reads the ledger' });
  });
});
