import { Injectable, type ClassProvider } from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';
import type { Nullable } from '@acme-libs/toolkit';

import { TagAggregate, type ITagCandidate } from '../../../domain';
import { TAG_REPOSITORY_PORT, type ITagRepositoryPort } from '../../../outbound';
import { TagPersistenceHost } from '../host/tag-persistence.host';

@Injectable()
export class TagRepository extends TagPersistenceHost implements ITagRepositoryPort {
  public static readonly PROVIDER: ClassProvider<ITagRepositoryPort> = {
    provide: TAG_REPOSITORY_PORT,
    useClass: TagRepository,
  };

  public async lockOne(tagId: string): Promise<Nullable<TagAggregate>> {
    const tagRow = await this.createTagBuilder().forLockOne(tagId).getOne();

    return tagRow && TagAggregate.reconstitute(tagRow);
  }

  public async insert(candidate: ITagCandidate): Promise<Nullable<TagAggregate>> {
    const { name } = candidate;
    const tagId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.tagRepository.insertOne({ name }),
    );

    return tagId === null ? null : await this.findStored(tagId);
  }

  public async update(tag: TagAggregate): Promise<Nullable<TagAggregate>> {
    const { id, name } = tag.toSnapshot();
    const updateResult = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.tagRepository.update({ id }, { name }),
    );

    return updateResult === null ? null : await this.findStored(id);
  }

  public async delete(tag: TagAggregate): Promise<void> {
    await this.tagRepository.delete({ id: tag.id });
  }

  private async findStored(tagId: string): Promise<TagAggregate> {
    const tagRow = await this.createTagBuilder().forOne(tagId).getOneOrFail();

    return TagAggregate.reconstitute(tagRow);
  }
}
