import { validateSync } from 'class-validator';

import { IsOptionalField } from '../is-optional-field.decorator';
import { RequiresField } from '../requires-field.decorator';

describe('RequiresField', () => {
  class ItemGetManyQueryDto {
    @IsOptionalField()
    @RequiresField('subjectType')
    public subjectId?: string;

    public subjectType?: string;
  }

  it.each([
    ['neither field', {}],
    ['the required field alone', { subjectType: 'product' }],
    ['both fields', { subjectType: 'product', subjectId: '42' }],
  ])('accepts %s', (_case, query) => {
    const errors = validateSync(Object.assign(new ItemGetManyQueryDto(), query));

    expect(errors).toEqual([]);
  });

  it('refuses the field without the required one', () => {
    const errors = validateSync(Object.assign(new ItemGetManyQueryDto(), { subjectId: '42' }));

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({
      requiresField: 'subjectId must come with subjectType',
    });
  });
});
