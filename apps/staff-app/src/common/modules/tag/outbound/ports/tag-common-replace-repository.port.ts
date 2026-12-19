import type {
  ITagCommonReplaceDeleteTagSubjectsQuery,
  ITagCommonReplaceFindTagSubjectsQuery,
  ITagCommonReplaceInsertTagSubjectsQuery,
  ITagCommonReplaceTagRecord,
  ITagCommonReplaceTagSubjectRecord,
} from '../types';

export interface ITagCommonReplaceRepositoryPort {
  lockMany(tagIds: string[]): Promise<ITagCommonReplaceTagRecord[]>;
  findTagSubjects(
    query: ITagCommonReplaceFindTagSubjectsQuery,
  ): Promise<ITagCommonReplaceTagSubjectRecord[]>;
  insertTagSubjects(query: ITagCommonReplaceInsertTagSubjectsQuery): Promise<void>;
  deleteTagSubjects(query: ITagCommonReplaceDeleteTagSubjectsQuery): Promise<void>;
}

export const TAG_COMMON_REPLACE_REPOSITORY_PORT = Symbol('TAG_COMMON_REPLACE_REPOSITORY_PORT');
