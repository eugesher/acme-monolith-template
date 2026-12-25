import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ProductCreateRequestDto } from '../product-create.request.dto';

describe('ProductCreateRequestDto', () => {
  it('accepts a valid sku and name', () => {
    const dto = plainToInstance(ProductCreateRequestDto, { sku: 'SKU-1001', name: 'Lamp' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['a lowercase sku', 'sku-1001'],
    ['a sku of two characters', 'AB'],
    ['a sku of 65 characters', `A${'B'.repeat(64)}`],
    ['a sku starting with a dash', '-SKU'],
  ])('rejects %s', (_case, sku) => {
    const dto = plainToInstance(ProductCreateRequestDto, { sku, name: 'Lamp' });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('sku');
    expect(errors[0].constraints).toEqual({
      matches:
        'sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
    });
  });

  it('rejects a number as the sku', () => {
    const dto = plainToInstance(ProductCreateRequestDto, { sku: 1001, name: 'Lamp' });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('sku');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(['matches', 'isString']);
  });

  it('counts the characters of a name, not its code units', () => {
    const dto = plainToInstance(ProductCreateRequestDto, {
      sku: 'SKU-1001',
      name: '😀'.repeat(255),
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('trims a padded name', () => {
    const dto = plainToInstance(ProductCreateRequestDto, { sku: 'SKU-1001', name: '  Lamp ' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto.name).toBe('Lamp');
  });

  it.each([
    ['an empty name', '', ['minLength']],
    ['a blank name', '   ', ['minLength']],
    ['a name of 256 characters', 'n'.repeat(256), ['maxLength']],
    ['a missing name', undefined, ['maxLength', 'minLength', 'isString']],
  ])('rejects %s', (_case, name, constraints) => {
    const dto = plainToInstance(ProductCreateRequestDto, { sku: 'SKU-1001', name });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('name');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });
});
