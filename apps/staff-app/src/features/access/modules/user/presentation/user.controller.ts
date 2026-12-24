import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseFilters,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses, ApiOverloadResponse } from '@acme-libs/http';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import {
  UserDisableCase,
  UserEnableCase,
  UserGetManyCase,
  UserGetOneCase,
  UserGetRolesCase,
  UserReassignRolesCase,
  UserRegisterCase,
} from '../application';
import { UserExceptionCodeEnum } from '../domain';
import {
  UserGetManyQueryDto,
  UserIdParamDto,
  UserPageResponseDto,
  UserReassignRolesRequestDto,
  UserRegisterRequestDto,
  UserResponseDto,
  UserRoleListResponseDto,
} from './dto';
import { UserHttpExceptionFilter } from './filters/user-http-exception.filter';

@ApiTags('Access/User')
@UseFilters(UserHttpExceptionFilter)
@Controller('access/users')
export class UserController {
  constructor(
    private readonly registerCase: UserRegisterCase,
    private readonly getManyCase: UserGetManyCase,
    private readonly getOneCase: UserGetOneCase,
    private readonly disableCase: UserDisableCase,
    private readonly enableCase: UserEnableCase,
    private readonly getRolesCase: UserGetRolesCase,
    private readonly reassignRolesCase: UserReassignRolesCase,
  ) {}

  @Post()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Create a staff user with their roles' })
  @ApiCreatedResponse({ type: UserResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    filterDetails: UserHttpExceptionFilter.DETAILS,
    codes: [
      UserExceptionCodeEnum.USER_EMAIL_INVALID,
      UserExceptionCodeEnum.USER_PASSWORD_TOO_WEAK,
      UserExceptionCodeEnum.USER_EMAIL_TAKEN,
      UserExceptionCodeEnum.USER_ROLE_NOT_FOUND,
    ],
  })
  @ApiOverloadResponse()
  public async register(@Body() request: UserRegisterRequestDto): Promise<UserResponseDto> {
    const { email, password, roleIds } = request;

    return await this.registerCase.execute({ email, password, roleIds });
  }

  @Get()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'List the staff users, newest first' })
  @ApiOkResponse({ type: UserPageResponseDto })
  public async getMany(@Query() query: UserGetManyQueryDto): Promise<UserPageResponseDto> {
    const { page, limit } = query;

    return await this.getManyCase.execute({ page, limit });
  }

  @Get(':userId')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Read a staff user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    filterDetails: UserHttpExceptionFilter.DETAILS,
    codes: [UserExceptionCodeEnum.USER_NOT_FOUND],
  })
  public async getOne(@Param() params: UserIdParamDto): Promise<UserResponseDto> {
    const { userId } = params;

    return await this.getOneCase.execute({ userId });
  }

  @Post(':userId/disable')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Disable a staff user; their token stops working at once' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    filterDetails: UserHttpExceptionFilter.DETAILS,
    codes: [
      UserExceptionCodeEnum.USER_NOT_FOUND,
      UserExceptionCodeEnum.USER_OWN_ACCESS_LOST,
      UserExceptionCodeEnum.USER_SELF_DISABLE,
    ],
  })
  public async disable(
    @Param() params: UserIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<UserResponseDto> {
    const { userId } = params;
    const { id: actorId } = user;

    return await this.disableCase.execute({ userId, actorId });
  }

  @Post(':userId/enable')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Enable a disabled staff user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    filterDetails: UserHttpExceptionFilter.DETAILS,
    codes: [UserExceptionCodeEnum.USER_NOT_FOUND],
  })
  public async enable(@Param() params: UserIdParamDto): Promise<UserResponseDto> {
    const { userId } = params;

    return await this.enableCase.execute({ userId });
  }

  @Get(':userId/roles')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'List the roles of a staff user, by id' })
  @ApiOkResponse({ type: UserRoleListResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    filterDetails: UserHttpExceptionFilter.DETAILS,
    codes: [UserExceptionCodeEnum.USER_NOT_FOUND],
  })
  public async getRoles(@Param() params: UserIdParamDto): Promise<UserRoleListResponseDto> {
    const { userId } = params;

    return await this.getRolesCase.execute({ userId });
  }

  @Put(':userId/roles')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Replace the roles of a staff user; answers them by id' })
  @ApiOkResponse({ type: UserRoleListResponseDto })
  @ApiErrorResponses({
    filterStatus: UserHttpExceptionFilter.STATUS,
    filterDetails: UserHttpExceptionFilter.DETAILS,
    codes: [
      UserExceptionCodeEnum.USER_NOT_FOUND,
      UserExceptionCodeEnum.USER_OWN_ACCESS_LOST,
      UserExceptionCodeEnum.USER_ROLE_NOT_FOUND,
    ],
  })
  public async reassignRoles(
    @Param() params: UserIdParamDto,
    @Body() request: UserReassignRolesRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<UserRoleListResponseDto> {
    const { userId } = params;
    const { roleIds } = request;
    const { id: actorId } = user;

    return await this.reassignRolesCase.execute({ userId, roleIds, actorId });
  }
}
