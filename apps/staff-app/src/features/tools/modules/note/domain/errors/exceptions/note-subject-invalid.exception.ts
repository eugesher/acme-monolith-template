import { NoteExceptionCodeEnum } from '../codes/note-exception-code.enum';
import { NoteBaseException } from './base/note-base.exception';

export class NoteSubjectInvalidException extends NoteBaseException {
  public readonly code = NoteExceptionCodeEnum.NOTE_SUBJECT_INVALID;

  constructor(field: string, requirement: string, message = `Note.${field} must ${requirement}`) {
    super(message);
  }
}
