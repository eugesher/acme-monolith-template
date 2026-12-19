import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { MaxChars } from '../max-chars.decorator';

describe('MaxChars', () => {
  class ItemCreateRequestDto {
    @MaxChars(3)
    public name: unknown;
  }

  it.each([
    ['three letters', 'abc'],
    ['three emoji of two UTF-16 units each', '😀😀😀'],
  ])('accepts %s', (_case, name) => {
    const request = plainToInstance(ItemCreateRequestDto, { name });

    expect(validateSync(request)).toEqual([]);
  });

  it.each([
    ['four letters', 'abcd'],
    ['four emoji', '😀😀😀😀'],
    ['a value that is not a text', 42],
  ])('refuses %s with the maxLength message', (_case, name) => {
    const request = plainToInstance(ItemCreateRequestDto, { name });

    const errors = validateSync(request);

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({
      maxLength: 'name must be shorter than or equal to 3 characters',
    });
  });
});
