import { NoteExceptionCodeEnum } from '../codes/note-exception-code.enum';
import { NoteBaseException } from './base/note-base.exception';

export class NoteVersionMismatchException extends NoteBaseException {
  public readonly code = NoteExceptionCodeEnum.NOTE_VERSION_MISMATCH;

  constructor(
    noteId: string,
    currentVersion: number,
    message = `Note ${noteId}: the If-Match version does not match the current version ${currentVersion}`,
  ) {
    super(message, { currentVersion });
  }
}
