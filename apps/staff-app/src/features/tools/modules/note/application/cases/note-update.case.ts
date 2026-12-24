import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { INoteView } from '../../outbound';
import type { NoteWriteService } from '../services/note-write.service';
import type { INoteUpdateCommand, INoteWriteView } from '../types';

export class NoteUpdateCase {
  constructor(
    private readonly writeService: NoteWriteService,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: INoteUpdateCommand): Promise<INoteView> {
    const { noteId, title, body, authorId, expectedVersion } = command;
    const { note, isChanged } = await this.writeService.write(
      { noteId, authorId, expectedVersion },
      (current) => current.update({ title, body, editorId: authorId }),
      (writeView) => this.announce(writeView),
    );

    if (!isChanged) {
      const { id, version } = note;

      this.logger.info({ id, authorId, version }, 'Note update was a no-op');
    }

    return note;
  }

  private async announce(writeView: INoteWriteView): Promise<void> {
    const { id, authorId, version } = writeView.note;

    this.logger.info({ id, authorId, version }, 'Note updated');

    await Promise.resolve();
  }
}
