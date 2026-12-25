import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { NoteGetListQueryDto } from '../note-get-list.query.dto';

describe('NoteGetListQueryDto', () => {
  it('accepts an empty query', () => {
    const dto = plainToInstance(NoteGetListQueryDto, {});

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it('turns the query strings into numbers and a boolean and keeps the subject', () => {
    const dto = plainToInstance(NoteGetListQueryDto, {
      page: '2',
      limit: '50',
      subjectType: 'product',
      subjectId: '42',
      resolved: 'false',
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toEqual({
      page: 2,
      limit: 50,
      subjectType: 'product',
      subjectId: '42',
      resolved: false,
    });
  });

  it('turns resolved=true into true', () => {
    const dto = plainToInstance(NoteGetListQueryDto, { resolved: 'true' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto).toEqual({ resolved: true });
  });

  it('accepts a subject type alone', () => {
    const dto = plainToInstance(NoteGetListQueryDto, { subjectType: 'product' });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['page zero', { page: '0' }, 'page', ['isPositive']],
    ['a fractional limit', { limit: '1.5' }, 'limit', ['isInt']],
    ['an uppercase subject type', { subjectType: 'Product' }, 'subjectType', ['matches']],
    [
      'a list of subject types',
      { subjectType: ['product', 'order'] },
      'subjectType',
      ['matches', 'isString'],
    ],
    ['a subject id alone', { subjectId: '42' }, 'subjectId', ['requiresField']],
    ['an empty subject id', { subjectType: 'product', subjectId: '' }, 'subjectId', ['minLength']],
    [
      'a subject id of 65 characters',
      { subjectType: 'product', subjectId: 's'.repeat(65) },
      'subjectId',
      ['maxLength'],
    ],
    [
      'a list of subject ids',
      { subjectType: 'product', subjectId: ['1', '2'] },
      'subjectId',
      ['maxLength', 'minLength', 'isString'],
    ],
    ['resolved=yes', { resolved: 'yes' }, 'resolved', ['isBoolean']],
    ['resolved=1', { resolved: '1' }, 'resolved', ['isBoolean']],
  ])('rejects %s', (_case, query, property, constraints) => {
    const dto = plainToInstance(NoteGetListQueryDto, query);

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe(property);
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });
});
