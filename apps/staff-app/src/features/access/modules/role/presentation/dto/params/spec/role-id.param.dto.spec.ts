import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { RoleIdParamDto } from '../role-id.param.dto';

describe('RoleIdParamDto', () => {
  it.each([
    ['a one-digit id', '4'],
    ['an id of 19 digits', '9223372036854775807'],
  ])('accepts %s', (_case, roleId) => {
    const dto = plainToInstance(RoleIdParamDto, { roleId });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['zero', '0'],
    ['a leading zero', '04'],
    ['a word', 'abc'],
    ['a number with a suffix', '1abc'],
    ['an id of 20 digits', '18446744073709551615'],
  ])('rejects %s', (_case, roleId) => {
    const dto = plainToInstance(RoleIdParamDto, { roleId });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({ matches: 'roleId must be a positive integer' });
  });
});
