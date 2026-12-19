import { Catch, HttpStatus } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';

import { AuthBaseException, AuthExceptionCodeEnum } from '../../domain';

@Catch(AuthBaseException)
export class AuthHttpExceptionFilter extends DomainHttpExceptionFilter<AuthBaseException> {
  public static readonly STATUS: Record<AuthBaseException['code'], HttpStatus> = {
    [AuthExceptionCodeEnum.AUTH_EMAIL_INVALID]: HttpStatus.BAD_REQUEST,
    [AuthExceptionCodeEnum.AUTH_PASSWORD_TOO_WEAK]: HttpStatus.BAD_REQUEST,
    [AuthExceptionCodeEnum.AUTH_INVALID_CREDENTIALS]: HttpStatus.UNAUTHORIZED,
    [AuthExceptionCodeEnum.AUTH_USER_DISABLED]: HttpStatus.FORBIDDEN,
    [AuthExceptionCodeEnum.AUTH_EMAIL_TAKEN]: HttpStatus.CONFLICT,
  };

  protected readonly status = AuthHttpExceptionFilter.STATUS;
}
