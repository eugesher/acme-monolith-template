import { DomainException } from '@acme-libs/domain';

import type { TagCommonExceptionCodeEnum } from '../../codes/tag-common-exception-code.enum';

export abstract class TagCommonBaseException extends DomainException {
  public abstract override readonly code: TagCommonExceptionCodeEnum;
}
