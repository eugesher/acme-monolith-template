import { Catch, HttpStatus } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';

import { UserBaseException, UserExceptionCodeEnum } from '../../domain';

@Catch(UserBaseException)
export class UserHttpExceptionFilter extends DomainHttpExceptionFilter<UserBaseException> {
  public static readonly STATUS: Record<UserBaseException['code'], HttpStatus> = {
    [UserExceptionCodeEnum.USER_EMAIL_INVALID]: HttpStatus.BAD_REQUEST,
    [UserExceptionCodeEnum.USER_PASSWORD_TOO_WEAK]: HttpStatus.BAD_REQUEST,
    [UserExceptionCodeEnum.USER_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [UserExceptionCodeEnum.USER_EMAIL_TAKEN]: HttpStatus.CONFLICT,
    [UserExceptionCodeEnum.USER_OWN_ACCESS_LOST]: HttpStatus.CONFLICT,
    [UserExceptionCodeEnum.USER_SELF_DISABLE]: HttpStatus.CONFLICT,
    [UserExceptionCodeEnum.USER_ROLE_NOT_FOUND]: HttpStatus.UNPROCESSABLE_ENTITY,
  };

  protected readonly status = UserHttpExceptionFilter.STATUS;
}
