import { Injectable, type ClassProvider } from '@nestjs/common';
import { In } from 'typeorm';

import {
  TAG_COMMON_REPLACE_REPOSITORY_PORT,
  type ITagCommonReplaceDeleteTagSubjectsQuery,
  type ITagCommonReplaceFindTagSubjectsQuery,
  type ITagCommonReplaceInsertTagSubjectsQuery,
  type ITagCommonReplaceRepositoryPort,
  type ITagCommonReplaceTagRecord,
  type ITagCommonReplaceTagSubjectRecord,
} from '../../../outbound';
import { TagCommonPersistenceHost } from '../host/tag-common-persistence.host';

@Injectable()
export class TagCommonReplaceRepository
  extends TagCommonPersistenceHost
  implements ITagCommonReplaceRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ITagCommonReplaceRepositoryPort> = {
    provide: TAG_COMMON_REPLACE_REPOSITORY_PORT,
    useClass: TagCommonReplaceRepository,
  };

  public async lockMany(tagIds: string[]): Promise<ITagCommonReplaceTagRecord[]> {
    if (tagIds.length === 0) {
      return [];
    }

    return await this.createTagBuilder().forLockMany(tagIds).getMany();
  }

  public async findTagSubjects(
    query: ITagCommonReplaceFindTagSubjectsQuery,
  ): Promise<ITagCommonReplaceTagSubjectRecord[]> {
    return await this.createTagSubjectBuilder().forSubject(query).getMany();
  }

  public async insertTagSubjects(query: ITagCommonReplaceInsertTagSubjectsQuery): Promise<void> {
    const { subjectType, subjectId, tagIds } = query;

    if (tagIds.length === 0) {
      return;
    }

    const tagSubjectRows = tagIds.map((tagId) => ({ tagId, subjectType, subjectId }));

    await this.tagSubjectRepository.insert(tagSubjectRows);
  }

  public async deleteTagSubjects(query: ITagCommonReplaceDeleteTagSubjectsQuery): Promise<void> {
    const { subjectType, subjectId, tagIds } = query;

    if (tagIds.length === 0) {
      return;
    }

    await this.tagSubjectRepository.delete({ tagId: In(tagIds), subjectType, subjectId });
  }
}
