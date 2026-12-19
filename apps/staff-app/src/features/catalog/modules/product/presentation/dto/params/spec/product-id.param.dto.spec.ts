import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ProductIdParamDto } from '../product-id.param.dto';

describe('ProductIdParamDto', () => {
  it.each([
    ['a one-digit id', '7'],
    ['an id of 19 digits', '9223372036854775807'],
  ])('accepts %s', (_case, productId) => {
    const dto = plainToInstance(ProductIdParamDto, { productId });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['zero', '0'],
    ['a leading zero', '012'],
    ['a negative id', '-1'],
    ['a word', 'abc'],
    ['an id of 20 digits', '18446744073709551615'],
  ])('rejects %s', (_case, productId) => {
    const dto = plainToInstance(ProductIdParamDto, { productId });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({ matches: 'productId must be a positive integer' });
  });
});
