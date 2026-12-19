import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { OrderIdParamDto } from '../order-id.param.dto';

describe('OrderIdParamDto', () => {
  it.each([
    ['a one-digit id', '7'],
    ['an id of 19 digits', '9223372036854775807'],
  ])('accepts %s', (_case, orderId) => {
    const dto = plainToInstance(OrderIdParamDto, { orderId });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['zero', '0'],
    ['a leading zero', '012'],
    ['a negative id', '-1'],
    ['a word', 'abc'],
    ['an id of 20 digits', '18446744073709551615'],
  ])('rejects %s', (_case, orderId) => {
    const dto = plainToInstance(OrderIdParamDto, { orderId });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({ matches: 'orderId must be a positive integer' });
  });
});
