import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { NoteNotFoundException, NoteVersionMismatchException } from '../../domain';
import type { INoteRepositoryPort } from '../../outbound';
import type { INoteDeleteCommand } from '../types';

export class NoteDeleteCase {
  constructor(
    private readonly repository: INoteRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: INoteDeleteCommand): Promise<void> {
    await this.transaction.run(() => this.delete(command));
  }

  private async delete(command: INoteDeleteCommand): Promise<void> {
    const { noteId, authorId, expectedVersion } = command;
    const note = await this.repository.lockOwned({ noteId, authorId });

    if (!note) {
      throw new NoteNotFoundException(noteId);
    }

    if (!note.isExpectedVersion(expectedVersion)) {
      throw new NoteVersionMismatchException(noteId, note.version);
    }

    await this.repository.delete(note);

    this.transaction.afterCommit(() => this.announce(noteId));
  }

  private async announce(noteId: string): Promise<void> {
    this.logger.info({ id: noteId }, 'Note deleted');

    await Promise.resolve();
  }
}
