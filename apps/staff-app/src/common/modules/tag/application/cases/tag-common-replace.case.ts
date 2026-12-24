import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { ITagCommonReplaceCommand, ITagCommonTagView } from '@acme-staff/contracts/tag';

import type { ITagCommonReadRepositoryPort, ITagCommonRepositoryPort } from '../../outbound';

export class TagCommonReplaceCase {
  constructor(
    private readonly repository: ITagCommonRepositoryPort,
    private readonly readRepository: ITagCommonReadRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: ITagCommonReplaceCommand): Promise<ITagCommonTagView[]> {
    return await this.transaction.run(() => this.replace(command));
  }

  private static subjectTagsOf(tags: ITagCommonTagView[]): { tagId: string }[] {
    return tags.map(({ id }) => ({ tagId: id }));
  }

  private async replace(command: ITagCommonReplaceCommand): Promise<ITagCommonTagView[]> {
    const { subjectType, subjectId, tagIds } = command;
    const tags = await this.readRepository.lockTags(tagIds);
    const knownTagIds = tags.map(({ id }) => id);
    const tagSubject = await this.repository.findOne({ subjectType, subjectId });
    const isReplaced = tagSubject.replace({ tagIds, knownTagIds });

    if (!isReplaced) {
      const subjectTags = TagCommonReplaceCase.subjectTagsOf(tags);

      this.logger.info({ subjectType, subjectId, subjectTags }, 'Subject tags replace was a no-op');

      return tags;
    }

    await this.repository.update(tagSubject);

    this.transaction.afterCommit(() => this.announce(command, tags));

    return tags;
  }

  private async announce(
    command: ITagCommonReplaceCommand,
    tags: ITagCommonTagView[],
  ): Promise<void> {
    const { subjectType, subjectId } = command;
    const subjectTags = TagCommonReplaceCase.subjectTagsOf(tags);

    this.logger.info({ subjectType, subjectId, subjectTags }, 'Subject tags replaced');

    await Promise.resolve();
  }
}
