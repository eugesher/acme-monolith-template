import { SelectQueryBuilder } from 'typeorm';

import type { TagSubject } from '@acme-staff/common/entities';

import type {
  ITagCommonFindSubjectIdsByTagQuery,
  ITagCommonReplaceFindTagSubjectsQuery,
} from '../../../outbound';

export class TagCommonPersistenceTagSubjectBuilder extends SelectQueryBuilder<TagSubject> {
  public forTag(query: ITagCommonFindSubjectIdsByTagQuery): this {
    const { subjectType, tagId } = query;

    this.select([`${this.alias}.tagId`, `${this.alias}.subjectType`, `${this.alias}.subjectId`])
      .where(`${this.alias}.tagId = :tagId`, { tagId })
      .andWhere(`${this.alias}.subjectType = :subjectType`, { subjectType });

    return this;
  }

  public forSubject(query: ITagCommonReplaceFindTagSubjectsQuery): this {
    const { subjectType, subjectId } = query;

    this.select([`${this.alias}.tagId`, `${this.alias}.subjectType`, `${this.alias}.subjectId`])
      .where(`${this.alias}.subjectType = :subjectType`, { subjectType })
      .andWhere(`${this.alias}.subjectId = :subjectId`, { subjectId });

    return this;
  }
}
