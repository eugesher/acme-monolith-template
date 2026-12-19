import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { NoteIdParamDto } from '../note-id.param.dto';

describe('NoteIdParamDto', () => {
  it.each([
    ['a one-digit id', '7'],
    ['an id of 19 digits', '9223372036854775807'],
  ])('accepts %s', (_case, noteId) => {
    const dto = plainToInstance(NoteIdParamDto, { noteId });

    const errors = validateSync(dto);

    expect(errors).toEqual([]);
  });

  it.each([
    ['zero', '0'],
    ['a leading zero', '012'],
    ['a negative id', '-1'],
    ['a word', 'abc'],
    ['an id of 20 digits', '18446744073709551615'],
  ])('rejects %s', (_case, noteId) => {
    const dto = plainToInstance(NoteIdParamDto, { noteId });

    const errors = validateSync(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].constraints).toEqual({ matches: 'noteId must be a positive integer' });
  });
});
