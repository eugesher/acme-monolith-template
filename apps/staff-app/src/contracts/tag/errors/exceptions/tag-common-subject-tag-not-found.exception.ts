import { TagCommonExceptionCodeEnum } from '../codes/tag-common-exception-code.enum';
import { TagCommonBaseException } from './base/tag-common-base.exception';

export class TagCommonSubjectTagNotFoundException extends TagCommonBaseException {
  public readonly code = TagCommonExceptionCodeEnum.TAG_SUBJECT_TAG_NOT_FOUND;

  constructor(
    public readonly missingTagIds: string[],
    message = 'Some of the tags do not exist',
  ) {
    super(message, { missingTagIds });
  }
}
