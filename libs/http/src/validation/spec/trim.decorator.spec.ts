import { plainToInstance } from 'class-transformer';

import { Trim } from '../trim.decorator';

describe('Trim', () => {
  class ItemCreateRequestDto {
    @Trim()
    public name: unknown;
  }

  it.each([
    ['trims the spaces around a text', '  shelf  ', 'shelf'],
    ['leaves a blank text empty', '   ', ''],
    ['keeps a value that is not a text', 42, 42],
  ])('%s', (_case, name, expected) => {
    const request = plainToInstance(ItemCreateRequestDto, { name });

    expect(request.name).toBe(expected);
  });
});
