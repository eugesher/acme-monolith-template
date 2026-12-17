import { IsString, validateSync } from 'class-validator';

import { IsOptionalField } from '../is-optional-field.decorator';

describe('IsOptionalField', () => {
  class ItemUpdateRequestDto {
    @IsOptionalField()
    @IsString()
    public name?: string | null;
  }

  it('accepts a field that was left out', () => {
    const errors = validateSync(new ItemUpdateRequestDto());

    expect(errors).toEqual([]);
  });

  it('runs the other checks on a given value', () => {
    const dto = Object.assign(new ItemUpdateRequestDto(), { name: 'Lamp' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('refuses null', () => {
    const dto = Object.assign(new ItemUpdateRequestDto(), { name: null });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({ isString: 'name must be a string' });
  });
});
