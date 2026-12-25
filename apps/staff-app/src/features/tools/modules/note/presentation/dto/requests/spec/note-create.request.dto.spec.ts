import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { NoteCreateRequestDto } from '../note-create.request.dto';

describe('NoteCreateRequestDto', () => {
  it.each([
    ['a note on a product', { subjectType: 'product', subjectId: '42', body: 'Refunded' }],
    [
      'a dashed subject type and the longest values',
      { subjectType: 'support-ticket', subjectId: 's'.repeat(64), body: 'b'.repeat(4000) },
    ],
    [
      'a title of 100 characters',
      { subjectType: 'product', subjectId: '42', title: 't'.repeat(100), body: 'Refunded' },
    ],
    [
      'an empty title, left to the body',
      { subjectType: 'product', subjectId: '42', title: '', body: 'Refunded' },
    ],
  ])('accepts %s', (_case, body) => {
    const dto = plainToInstance(NoteCreateRequestDto, body);

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['an uppercase subject type', 'Product'],
    ['a one-letter subject type', 'i'],
    ['a subject type with a digit', 'product2'],
    ['a subject type starting with a dash', '-product'],
  ])('rejects %s', (_case, subjectType) => {
    const dto = plainToInstance(NoteCreateRequestDto, {
      subjectType,
      subjectId: '42',
      body: 'Refunded',
    });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('subjectType');
    expect(errors[0].constraints).toEqual({
      matches: 'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
    });
  });

  it('rejects a number as the subject type', () => {
    const dto = plainToInstance(NoteCreateRequestDto, {
      subjectType: 42,
      subjectId: '42',
      body: 'Refunded',
    });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('subjectType');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(['matches', 'isString']);
  });

  it.each([
    ['an empty subject id', '', ['minLength']],
    ['a blank subject id', '  ', ['minLength']],
    ['a subject id of 65 characters', 's'.repeat(65), ['maxLength']],
    ['a number as the subject id', 42, ['maxLength', 'minLength', 'isString']],
  ])('rejects %s', (_case, subjectId, constraints) => {
    const dto = plainToInstance(NoteCreateRequestDto, {
      subjectType: 'product',
      subjectId,
      body: 'Refunded',
    });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('subjectId');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });

  it.each([
    ['an empty body', '', ['minLength']],
    ['a blank body', '   ', ['minLength']],
    ['a body of 4001 characters', 'b'.repeat(4001), ['maxLength']],
    ['a body of 4001 emoji', '😀'.repeat(4001), ['maxLength']],
    ['a missing body', undefined, ['maxLength', 'minLength', 'isString']],
  ])('rejects %s', (_case, body, constraints) => {
    const dto = plainToInstance(NoteCreateRequestDto, {
      subjectType: 'product',
      subjectId: '42',
      body,
    });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('body');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });

  it.each([
    ['a title of 101 characters', 't'.repeat(101), ['maxLength']],
    ['a title of 101 emoji', '😀'.repeat(101), ['maxLength']],
    ['a number as the title', 42, ['maxLength', 'isString']],
  ])('rejects %s', (_case, title, constraints) => {
    const dto = plainToInstance(NoteCreateRequestDto, {
      subjectType: 'product',
      subjectId: '42',
      title,
      body: 'Refunded',
    });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('title');
    expect(Object.keys(errors[0].constraints ?? {})).toEqual(constraints);
  });

  it('trims the subject id, title and body and counts them in characters', () => {
    const dto = plainToInstance(NoteCreateRequestDto, {
      subjectType: 'product',
      subjectId: ' 42 ',
      title: `  ${'😀'.repeat(100)} `,
      body: ` ${'😀'.repeat(4000)}  `,
    });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
    expect(dto.subjectId).toBe('42');
    expect(dto.title).toBe('😀'.repeat(100));
    expect(dto.body).toBe('😀'.repeat(4000));
  });
});
