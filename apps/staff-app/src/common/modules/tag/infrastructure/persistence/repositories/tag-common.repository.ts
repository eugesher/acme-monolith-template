import { Injectable, type ClassProvider } from '@nestjs/common';
import { In } from 'typeorm';

import { TagSubjectAggregate } from '../../../domain';
import {
  TAG_COMMON_REPOSITORY_PORT,
  type ITagCommonRepositoryPort,
  type ITagCommonSubjectQuery,
} from '../../../outbound';
import { TagCommonPersistenceHost } from '../host/tag-common-persistence.host';

@Injectable()
export class TagCommonRepository
  extends TagCommonPersistenceHost
  implements ITagCommonRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ITagCommonRepositoryPort> = {
    provide: TAG_COMMON_REPOSITORY_PORT,
    useClass: TagCommonRepository,
  };

  public async findOne(query: ITagCommonSubjectQuery): Promise<TagSubjectAggregate> {
    const { subjectType, subjectId } = query;
    const tagSubjectRows = await this.createTagSubjectBuilder().forSubject(query).getMany();

    return TagSubjectAggregate.reconstitute({
      subjectType,
      subjectId,
      tagIds: tagSubjectRows.map(({ tagId }) => tagId),
    });
  }

  public async update(tagSubject: TagSubjectAggregate): Promise<TagSubjectAggregate> {
    const { id, pendingChanges } = tagSubject;
    const { subjectType, subjectId } = id;
    const { addedTagIds, removedTagIds } = pendingChanges;

    if (removedTagIds.length > 0) {
      await this.tagSubjectRepository.delete({ tagId: In(removedTagIds), subjectType, subjectId });
    }

    if (addedTagIds.length > 0) {
      await this.tagSubjectRepository.insert(
        addedTagIds.map((tagId) => ({ tagId, subjectType, subjectId })),
      );
    }

    return TagSubjectAggregate.reconstitute(tagSubject.toSnapshot());
  }
}
