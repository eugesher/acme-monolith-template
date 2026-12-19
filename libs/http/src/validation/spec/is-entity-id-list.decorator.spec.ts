import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { IsEntityIdList } from '../is-entity-id-list.decorator';

describe('IsEntityIdList', () => {
  class ItemTagsReplaceRequestDto {
    @IsEntityIdList({ example: ['300'], description: 'The ids of the tags', maxItems: 2 })
    public tagIds: string[];
  }

  const constraintsOf = (tagIds: unknown): unknown => {
    const errors = validateSync(plainToInstance(ItemTagsReplaceRequestDto, { tagIds }));

    return errors.map((error) => error.constraints);
  };

  it.each([
    ['an empty list', []],
    ['a list at its maximum', ['300', '301']],
  ])('accepts %s', (_case, tagIds) => {
    expect(constraintsOf(tagIds)).toEqual([]);
  });

  it.each([
    [
      'a list above its maximum',
      ['300', '301', '302'],
      { arrayMaxSize: 'tagIds must contain no more than 2 elements' },
    ],
    [
      'an id that is not a positive integer',
      ['fragile'],
      { matches: 'each value in tagIds must be a positive integer' },
    ],
    [
      'a value that is not a list',
      '300',
      {
        arrayMaxSize: 'tagIds must contain no more than 2 elements',
        isArray: 'tagIds must be an array',
      },
    ],
  ])('refuses %s', (_case, tagIds, constraints) => {
    expect(constraintsOf(tagIds)).toEqual([constraints]);
  });

  it('documents the list with its item pattern and its maximum', () => {
    const property: unknown = Reflect.getMetadata(
      'swagger/apiModelProperties',
      ItemTagsReplaceRequestDto.prototype,
      'tagIds',
    );

    expect(property).toEqual({
      example: ['300'],
      description: 'The ids of the tags',
      type: String,
      isArray: true,
      pattern: '^[1-9]\\d{0,18}$',
      maxItems: 2,
    });
  });
});
