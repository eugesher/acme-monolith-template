import type { ITagSubjectId } from './tag-subject-id.interface';

export interface ITagSubjectSnapshot extends ITagSubjectId {
  readonly tagIds: readonly string[];
}
