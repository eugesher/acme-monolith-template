import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { TagNameTakenException, TagNotFoundException } from '../../domain';
import type { ITagRepositoryPort, ITagView } from '../../outbound';
import type { ITagUpdateCommand } from '../types';

export class TagUpdateCase {
  constructor(
    private readonly repository: ITagRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: ITagUpdateCommand): Promise<ITagView> {
    return await this.transaction.run(() => this.update(command));
  }

  private async update(command: ITagUpdateCommand): Promise<ITagView> {
    const { tagId, name } = command;
    const tag = await this.repository.lockOne(tagId);

    if (!tag) {
      throw new TagNotFoundException(tagId);
    }

    const isUpdated = tag.update({ name });
    const changedTag = tag.toSnapshot();

    if (!isUpdated) {
      this.logger.info({ id: tagId, name: changedTag.name }, 'Tag update was a no-op');

      return changedTag;
    }

    const storedTag = await this.repository.update(tag);

    if (!storedTag) {
      throw new TagNameTakenException(changedTag.name);
    }

    const updatedTag = storedTag.toSnapshot();

    this.transaction.afterCommit(() => this.announce(updatedTag));

    return updatedTag;
  }

  private async announce(tag: ITagView): Promise<void> {
    const { id, name } = tag;

    this.logger.info({ id, name }, 'Tag updated');

    await Promise.resolve();
  }
}
