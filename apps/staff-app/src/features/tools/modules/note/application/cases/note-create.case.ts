import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { NoteAggregate, type INoteCandidate } from '../../domain';
import type { INoteRepositoryPort, INoteView } from '../../outbound';
import type { INoteCreateCommand } from '../types';

export class NoteCreateCase {
  constructor(
    private readonly repository: INoteRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: INoteCreateCommand): Promise<INoteView> {
    const candidate = NoteAggregate.initCandidate(command);

    return await this.transaction.run(() => this.create(candidate));
  }

  private async create(candidate: INoteCandidate): Promise<INoteView> {
    const createdNote = await this.repository.insert(candidate);
    const note = createdNote.toSnapshot();

    this.transaction.afterCommit(() => this.announce(note));

    return note;
  }

  private async announce(note: INoteView): Promise<void> {
    const { id, subjectType, subjectId, authorId } = note;

    this.logger.info({ id, subjectType, subjectId, authorId }, 'Note created');

    await Promise.resolve();
  }
}
