import { Catch, HttpStatus } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';

import { AuthBaseException, AuthExceptionCodeEnum } from '../../domain';

@Catch(AuthBaseException)
export class AuthHttpExceptionFilter extends DomainHttpExceptionFilter<AuthBaseException> {
  public static readonly STATUS: Record<AuthBaseException['code'], HttpStatus> = {
    [AuthExceptionCodeEnum.AUTH_INVALID_CREDENTIALS]: HttpStatus.UNAUTHORIZED,
    [AuthExceptionCodeEnum.AUTH_USER_INACTIVE]: HttpStatus.FORBIDDEN,
    [AuthExceptionCodeEnum.AUTH_USER_NOT_FOUND]: HttpStatus.NOT_FOUND,
  };

  protected readonly status = AuthHttpExceptionFilter.STATUS;
}
