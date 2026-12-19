import type { ITagCommonReplaceTag } from './tag-common-replace-tag.interface';

export interface ITagCommonReplaceLoggerPayloadBuild {
  subjectType: string;
  subjectId: string;
  tags: ITagCommonReplaceTag[];
}
