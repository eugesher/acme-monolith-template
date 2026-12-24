import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  TAG_COMMON_READ_REPOSITORY_PORT,
  type ITagCommonLinkedTagView,
  type ITagCommonListSubjectIdsQuery,
  type ITagCommonReadRepositoryPort,
  type ITagCommonSubjectQuery,
} from '../../../outbound';
import { TagCommonPersistenceHost } from '../host/tag-common-persistence.host';

@Injectable()
export class TagCommonReadRepository
  extends TagCommonPersistenceHost
  implements ITagCommonReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ITagCommonReadRepositoryPort> = {
    provide: TAG_COMMON_READ_REPOSITORY_PORT,
    useClass: TagCommonReadRepository,
  };

  public async listTags(query: ITagCommonSubjectQuery): Promise<ITagCommonLinkedTagView[]> {
    const tagRows = await this.createTagBuilder().forSubject(query).getMany();

    return tagRows.map(({ id, name }) => ({ id, name }));
  }

  public async listSubjectIds(query: ITagCommonListSubjectIdsQuery): Promise<string[]> {
    const tagSubjectRows = await this.createTagSubjectBuilder().forTag(query).getMany();

    return tagSubjectRows.map(({ subjectId }) => subjectId);
  }

  public async lockTags(tagIds: readonly string[]): Promise<ITagCommonLinkedTagView[]> {
    if (tagIds.length === 0) {
      return [];
    }

    const tagRows = await this.createTagBuilder().forLockMany(tagIds).getMany();

    return tagRows.map(({ id, name }) => ({ id, name }));
  }
}
