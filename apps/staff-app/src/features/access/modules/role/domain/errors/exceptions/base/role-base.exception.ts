import { DomainException } from '@acme-libs/domain';
import type { IdentityExceptionCodeEnum } from '@acme-libs/kernel';

export abstract class RoleBaseException extends DomainException {
  public abstract override readonly code:
    | IdentityExceptionCodeEnum.AUTH_ACCESS_MANAGER_REQUIRED
    | IdentityExceptionCodeEnum.AUTH_ROLE_NAME_TAKEN
    | IdentityExceptionCodeEnum.AUTH_ROLE_NOT_FOUND;
}
