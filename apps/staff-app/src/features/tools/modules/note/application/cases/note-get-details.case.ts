import { NoteNotFoundException } from '../../domain';
import type { INoteReadRepositoryPort, INoteView } from '../../outbound';
import type { INoteGetDetailsCommand } from '../types';

export class NoteGetDetailsCase {
  constructor(private readonly readRepository: INoteReadRepositoryPort) {}

  public async execute(command: INoteGetDetailsCommand): Promise<INoteView> {
    const { noteId, authorId } = command;
    const note = await this.readRepository.findOwned({ noteId, authorId });

    if (!note) {
      throw new NoteNotFoundException(noteId);
    }

    return note;
  }
}
