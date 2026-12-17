import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseFilters,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses } from '@acme-libs/http';
import { IdentityExceptionCodeEnum, PermissionCodeEnum } from '@acme-libs/kernel';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import {
  UserDisableCase,
  UserEnableCase,
  UserReassignRolesCase,
  UserRegisterCase,
} from '../application';
import {
  UserHttpExceptionFilter,
  UserIdParamDto,
  UserRegisterRequestDto,
  UserResponseDto,
  UserRolesReassignRequestDto,
  UserRolesResponseDto,
  UserStatusResponseDto,
} from '../presentation';

@ApiTags('Access/User')
@UseFilters(UserHttpExceptionFilter)
@Controller('access/users')
export class UserController {
  constructor(
    private readonly registerCase: UserRegisterCase,
    private readonly reassignRolesCase: UserReassignRolesCase,
    private readonly disableCase: UserDisableCase,
    private readonly enableCase: UserEnableCase,
  ) {}

  @Post()
  @RequiresPermission(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Create a principal' })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    codes: [
      IdentityExceptionCodeEnum.AUTH_EMAIL_INVALID,
      IdentityExceptionCodeEnum.AUTH_PASSWORD_TOO_WEAK,
      IdentityExceptionCodeEnum.AUTH_EMAIL_TAKEN,
      IdentityExceptionCodeEnum.AUTH_ROLE_NOT_FOUND,
    ],
  })
  public async register(@Body() body: UserRegisterRequestDto): Promise<UserResponseDto> {
    const { email, password, roleIds } = body;

    return await this.registerCase.execute({ email, password, roleIds });
  }

  @Put(':userId/roles')
  @RequiresPermission(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Reassign the roles of a principal' })
  @ApiOkResponse({ type: UserRolesResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    codes: [
      IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND,
      IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST,
      IdentityExceptionCodeEnum.AUTH_ROLE_NOT_FOUND,
    ],
  })
  public async reassignRoles(
    @Param() params: UserIdParamDto,
    @Body() body: UserRolesReassignRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<UserRolesResponseDto> {
    const { userId } = params;
    const { roleIds } = body;
    const { id: actorId } = user;

    return await this.reassignRolesCase.execute({ userId, roleIds, actorId });
  }

  @Post(':userId/disable')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Disable a principal; their token stops working at once' })
  @ApiOkResponse({ type: UserStatusResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    codes: [
      IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND,
      IdentityExceptionCodeEnum.AUTH_SELF_DISABLE,
      IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST,
    ],
  })
  public async disable(
    @Param() params: UserIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<UserStatusResponseDto> {
    const { userId } = params;
    const { id: actorId } = user;

    return await this.disableCase.execute({ userId, actorId });
  }

  @Post(':userId/enable')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Enable a disabled principal' })
  @ApiOkResponse({ type: UserStatusResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    codes: [IdentityExceptionCodeEnum.AUTH_USER_NOT_FOUND],
  })
  public async enable(@Param() params: UserIdParamDto): Promise<UserStatusResponseDto> {
    const { userId } = params;

    return await this.enableCase.execute({ userId });
  }
}
