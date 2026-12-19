import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { PageQueryDto } from '../page.query.dto';

describe('PageQueryDto', () => {
  it('accepts an empty query string', () => {
    const dto = plainToInstance(PageQueryDto, {});

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('turns the page window of the query string into numbers', () => {
    const dto = plainToInstance(PageQueryDto, { page: '2', limit: '50' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toEqual({ page: 2, limit: 50 });
  });

  it('accepts a page of 1000 and a limit of 100', () => {
    const dto = plainToInstance(PageQueryDto, { page: '1000', limit: '100' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toEqual({ page: 1000, limit: 100 });
  });

  it.each([
    ['a page of zero', { page: '0' }, 'page', ['isPositive']],
    ['a word as the page', { page: 'first' }, 'page', ['max', 'isPositive', 'isInt']],
    ['a fractional limit', { limit: '2.5' }, 'limit', ['isInt']],
    ['a limit of zero', { limit: '0' }, 'limit', ['isPositive']],
    ['a page above 1000', { page: '1001' }, 'page', ['max']],
    ['a limit above 100', { limit: '101' }, 'limit', ['max']],
  ])('rejects %s', (_case, query, property, constraints) => {
    const dto = plainToInstance(PageQueryDto, query);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });

  it('documents the bounds and the defaults of the page window', () => {
    const property = (name: string): unknown =>
      Reflect.getMetadata('swagger/apiModelProperties', PageQueryDto.prototype, name);

    expect([property('page'), property('limit')]).toEqual([
      expect.objectContaining({ type: 'integer', minimum: 1, maximum: 1000, default: 1 }),
      expect.objectContaining({ type: 'integer', minimum: 1, maximum: 100, default: 20 }),
    ]);
  });
});
