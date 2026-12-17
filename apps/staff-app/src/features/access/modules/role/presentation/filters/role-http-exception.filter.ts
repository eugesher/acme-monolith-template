import { Catch, HttpStatus } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';

import { RoleBaseException, RoleExceptionCodeEnum } from '../../domain';

@Catch(RoleBaseException)
export class RoleHttpExceptionFilter extends DomainHttpExceptionFilter<RoleBaseException> {
  public static readonly STATUS: Record<RoleBaseException['code'], HttpStatus> = {
    [RoleExceptionCodeEnum.ROLE_NAME_INVALID]: HttpStatus.BAD_REQUEST,
    [RoleExceptionCodeEnum.ROLE_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [RoleExceptionCodeEnum.ROLE_NAME_TAKEN]: HttpStatus.CONFLICT,
    [RoleExceptionCodeEnum.ROLE_OWN_ACCESS_LOST]: HttpStatus.CONFLICT,
  };

  protected readonly status = RoleHttpExceptionFilter.STATUS;
}
