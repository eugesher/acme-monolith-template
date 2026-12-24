import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { INoteView } from '../../outbound';
import type { NoteWriteService } from '../services/note-write.service';
import type { INoteResolveCommand, INoteWriteView } from '../types';

export class NoteResolveCase {
  constructor(
    private readonly writeService: NoteWriteService,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: INoteResolveCommand): Promise<INoteView> {
    const { noteId, authorId, expectedVersion } = command;
    const { note, isChanged } = await this.writeService.write(
      { noteId, authorId, expectedVersion },
      (current) => current.resolve(),
      (writeView) => this.announce(writeView),
    );

    if (!isChanged) {
      const { id, version } = note;

      this.logger.info({ id, version }, 'Note resolve was a no-op');
    }

    return note;
  }

  private async announce(writeView: INoteWriteView): Promise<void> {
    const { id, version } = writeView.note;

    this.logger.info({ id, version }, 'Note resolved');

    await Promise.resolve();
  }
}
