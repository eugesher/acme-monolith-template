import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ProductUpdateRequestDto } from '../product-update.request.dto';

describe('ProductUpdateRequestDto', () => {
  it('accepts a name of 255 characters', () => {
    const dto = plainToInstance(ProductUpdateRequestDto, { name: 'n'.repeat(255) });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('accepts a body without a name', () => {
    const dto = plainToInstance(ProductUpdateRequestDto, {});

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('trims a padded name', () => {
    const dto = plainToInstance(ProductUpdateRequestDto, { name: ' Lamp  ' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto.name).toBe('Lamp');
  });

  it.each([
    ['an empty name', '', ['minLength']],
    ['a blank name', '  ', ['minLength']],
    ['a name of 256 characters', 'n'.repeat(256), ['maxLength']],
    ['a number', 7, ['maxLength', 'minLength', 'isString']],
    ['null', null, ['maxLength', 'minLength', 'isString']],
  ])('rejects %s', (_case, name, constraints) => {
    const dto = plainToInstance(ProductUpdateRequestDto, { name });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('name');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });
});
