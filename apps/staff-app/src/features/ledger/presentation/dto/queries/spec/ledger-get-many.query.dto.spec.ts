import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { LedgerGetManyQueryDto } from '../ledger-get-many.query.dto';

describe('LedgerGetManyQueryDto', () => {
  it('accepts an empty query string', () => {
    const dto = plainToInstance(LedgerGetManyQueryDto, {});

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('turns the page window of the query string into numbers', () => {
    const dto = plainToInstance(LedgerGetManyQueryDto, { page: '2', limit: '50' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toEqual({ page: 2, limit: 50 });
  });

  it('accepts a subject type on its own', () => {
    const dto = plainToInstance(LedgerGetManyQueryDto, { subjectType: 'product' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('accepts every filter', () => {
    const dto = plainToInstance(LedgerGetManyQueryDto, {
      subjectType: 'product',
      subjectId: '12',
      correlationId: '0b8f4f9e-4c1d-4a8e-9a57-3f1e2d6c7b90',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['a page of zero', { page: '0' }, 'page', 'isPositive'],
    ['a page that is not a number', { page: 'first' }, 'page', 'isInt'],
    ['a fractional limit', { limit: '2.5' }, 'limit', 'isInt'],
    ['a limit of zero', { limit: '0' }, 'limit', 'isPositive'],
    ['a limit above 100', { limit: '101' }, 'limit', 'max'],
    [
      'a subject type that is not one of the ledger',
      { subjectType: 'note' },
      'subjectType',
      'isEnum',
    ],
    ['an empty subject id', { subjectType: 'product', subjectId: '' }, 'subjectId', 'minLength'],
    [
      'a subject id longer than 64',
      { subjectType: 'product', subjectId: '1'.repeat(65) },
      'subjectId',
      'maxLength',
    ],
    [
      'a list of subject ids',
      { subjectType: 'product', subjectId: ['1', '2'] },
      'subjectId',
      'isString',
    ],
    ['a subject id without its type', { subjectId: '12' }, 'subjectId', 'requiresField'],
    [
      'a correlation id that is not a UUID',
      { correlationId: 'request-1' },
      'correlationId',
      'isUuid',
    ],
  ])('rejects %s', (_case, query, property, constraint) => {
    const dto = plainToInstance(LedgerGetManyQueryDto, query);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toContain(constraint);
  });
});
