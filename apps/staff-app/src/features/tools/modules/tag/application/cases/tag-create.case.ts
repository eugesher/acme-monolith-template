import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { TagAggregate, TagNameTakenException, type ITagCandidate } from '../../domain';
import type { ITagRepositoryPort, ITagView } from '../../outbound';
import type { ITagCreateCommand } from '../types';

export class TagCreateCase {
  constructor(
    private readonly repository: ITagRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: ITagCreateCommand): Promise<ITagView> {
    const candidate = TagAggregate.initCandidate(command);

    return await this.transaction.run(() => this.create(candidate));
  }

  private async create(candidate: ITagCandidate): Promise<ITagView> {
    const createdTag = await this.repository.insert(candidate);

    if (!createdTag) {
      throw new TagNameTakenException(candidate.name);
    }

    const tag = createdTag.toSnapshot();

    this.transaction.afterCommit(() => this.announce(tag));

    return tag;
  }

  private async announce(tag: ITagView): Promise<void> {
    const { id, name } = tag;

    this.logger.info({ id, name }, 'Tag created');

    await Promise.resolve();
  }
}
