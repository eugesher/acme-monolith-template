import type { TagSubject } from '@acme-staff/common/entities';

export type ITagCommonReplaceFindTagSubjectsQuery = Pick<TagSubject, 'subjectType' | 'subjectId'>;

export type ITagCommonReplaceInsertTagSubjectsQuery = Pick<
  TagSubject,
  'subjectType' | 'subjectId'
> & {
  tagIds: string[];
};

export type ITagCommonReplaceDeleteTagSubjectsQuery = Pick<
  TagSubject,
  'subjectType' | 'subjectId'
> & {
  tagIds: string[];
};
