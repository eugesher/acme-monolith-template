import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { TagNotFoundException } from '../../domain';
import type { ITagRepositoryPort } from '../../outbound';
import type { ITagDeleteCommand } from '../types';

export class TagDeleteCase {
  constructor(
    private readonly repository: ITagRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: ITagDeleteCommand): Promise<void> {
    await this.transaction.run(() => this.delete(command));
  }

  private async delete(command: ITagDeleteCommand): Promise<void> {
    const { tagId } = command;
    const tag = await this.repository.lockOne(tagId);

    if (!tag) {
      throw new TagNotFoundException(tagId);
    }

    await this.repository.delete(tag);

    this.transaction.afterCommit(() => this.announce(tagId));
  }

  private async announce(tagId: string): Promise<void> {
    this.logger.info({ id: tagId }, 'Tag deleted');

    await Promise.resolve();
  }
}
