import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { UserReassignRolesRequestDto } from '../user-reassign-roles.request.dto';

describe('UserReassignRolesRequestDto', () => {
  it.each([
    ['a list of role ids', ['2', '3']],
    ['an empty list', []],
  ])('accepts %s', (_case, roleIds) => {
    const dto = plainToInstance(UserReassignRolesRequestDto, { roleIds });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['a missing list', {}, 'isArray'],
    ['a string instead of a list', { roleIds: '2' }, 'isArray'],
    ['a role name among the ids', { roleIds: ['2', 'viewer'] }, 'matches'],
    [
      '21 ids',
      { roleIds: Array.from({ length: 21 }, (_, index) => String(index + 1)) },
      'arrayMaxSize',
    ],
  ])('rejects %s', (_case, body, constraint) => {
    const dto = plainToInstance(UserReassignRolesRequestDto, body);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('roleIds');
    expect(Object.keys(errors[0].constraints ?? {})).toContain(constraint);
  });
});
