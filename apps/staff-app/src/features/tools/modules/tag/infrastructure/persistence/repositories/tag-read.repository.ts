import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type { Tag } from '@acme-staff/common/entities';

import {
  TAG_READ_REPOSITORY_PORT,
  type ITagListQuery,
  type ITagReadRepositoryPort,
  type ITagView,
} from '../../../outbound';
import { TagPersistenceHost } from '../host/tag-persistence.host';

@Injectable()
export class TagReadRepository extends TagPersistenceHost implements ITagReadRepositoryPort {
  public static readonly PROVIDER: ClassProvider<ITagReadRepositoryPort> = {
    provide: TAG_READ_REPOSITORY_PORT,
    useClass: TagReadRepository,
  };

  public async list(query: ITagListQuery): Promise<[ITagView[], number]> {
    const [tagRows, total] = await this.createTagBuilder().forList(query).getManyAndCount();

    return [tagRows.map((tagRow) => TagReadRepository.toView(tagRow)), total];
  }

  public async findOne(tagId: string): Promise<Nullable<ITagView>> {
    const tagRow = await this.createTagBuilder().forOne(tagId).getOne();

    return tagRow && TagReadRepository.toView(tagRow);
  }

  private static toView(tagRow: Tag): ITagView {
    const { id, name, createdAt, updatedAt } = tagRow;

    return {
      id,
      name,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
  }
}
