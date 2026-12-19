import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { IsEnumList } from '../is-enum-list.decorator';

enum ItemColorEnum {
  RED = 'red',
  BLUE = 'blue',
}

describe('IsEnumList', () => {
  class ItemColorsReplaceRequestDto {
    @IsEnumList(ItemColorEnum, { example: [ItemColorEnum.RED], maxItems: 2 })
    public colors: ItemColorEnum[];
  }

  const constraintsOf = (colors: unknown): unknown => {
    const errors = validateSync(plainToInstance(ItemColorsReplaceRequestDto, { colors }));

    return errors.map((error) => error.constraints);
  };

  it.each([
    ['an empty list', []],
    ['a list at its maximum', ['red', 'blue']],
  ])('accepts %s', (_case, colors) => {
    expect(constraintsOf(colors)).toEqual([]);
  });

  it.each([
    [
      'a value outside the enum',
      ['green'],
      { isEnum: 'each value in colors must be one of the following values: red, blue' },
    ],
    [
      'a list above its maximum',
      ['red', 'blue', 'red'],
      { arrayMaxSize: 'colors must contain no more than 2 elements' },
    ],
  ])('refuses %s', (_case, colors, constraints) => {
    expect(constraintsOf(colors)).toEqual([constraints]);
  });

  it('documents the list with its enum and its maximum', () => {
    const property: unknown = Reflect.getMetadata(
      'swagger/apiModelProperties',
      ItemColorsReplaceRequestDto.prototype,
      'colors',
    );

    expect(property).toEqual(
      expect.objectContaining({
        type: 'array',
        items: { type: 'string', enum: ['red', 'blue'] },
        example: [ItemColorEnum.RED],
        maxItems: 2,
      }),
    );
  });
});
