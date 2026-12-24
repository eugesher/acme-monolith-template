import { Body, Controller, Get, Param, Post, Put, UseFilters } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses } from '@acme-libs/http';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import {
  RoleCreateCase,
  RoleGetManyCase,
  RoleGetOneCase,
  RoleGetPermissionsCase,
  RoleReassignPermissionsCase,
} from '../application';
import { RoleExceptionCodeEnum } from '../domain';
import {
  PermissionListResponseDto,
  RoleCreateRequestDto,
  RoleIdParamDto,
  RoleListResponseDto,
  RoleReassignPermissionsRequestDto,
  RoleResponseDto,
} from './dto';
import { RoleHttpExceptionFilter } from './filters/role-http-exception.filter';

@ApiTags('Access/Role')
@UseFilters(RoleHttpExceptionFilter)
@Controller('access/roles')
export class RoleController {
  constructor(
    private readonly createCase: RoleCreateCase,
    private readonly getManyCase: RoleGetManyCase,
    private readonly getOneCase: RoleGetOneCase,
    private readonly getPermissionsCase: RoleGetPermissionsCase,
    private readonly reassignPermissionsCase: RoleReassignPermissionsCase,
  ) {}

  @Post()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Create a role with its permissions' })
  @ApiCreatedResponse({ type: RoleResponseDto })
  @ApiErrorResponses({
    filterStatus: RoleHttpExceptionFilter.STATUS,
    codes: [RoleExceptionCodeEnum.ROLE_NAME_TAKEN],
  })
  public async create(@Body() request: RoleCreateRequestDto): Promise<RoleResponseDto> {
    const { name, description, permissionCodes } = request;

    return await this.createCase.execute({ name, description, permissionCodes });
  }

  @Get()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'List roles and the permissions they grant, by id' })
  @ApiOkResponse({ type: RoleListResponseDto })
  public async getMany(): Promise<RoleListResponseDto> {
    return await this.getManyCase.execute();
  }

  @Get(':roleId')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Read a role' })
  @ApiOkResponse({ type: RoleResponseDto })
  @ApiErrorResponses({
    filterStatus: RoleHttpExceptionFilter.STATUS,
    codes: [RoleExceptionCodeEnum.ROLE_NOT_FOUND],
  })
  public async getOne(@Param() params: RoleIdParamDto): Promise<RoleResponseDto> {
    const { roleId } = params;

    return await this.getOneCase.execute({ roleId });
  }

  @Get(':roleId/permissions')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'List the permissions of a role, by code' })
  @ApiOkResponse({ type: PermissionListResponseDto })
  @ApiErrorResponses({
    filterStatus: RoleHttpExceptionFilter.STATUS,
    codes: [RoleExceptionCodeEnum.ROLE_NOT_FOUND],
  })
  public async getPermissions(@Param() params: RoleIdParamDto): Promise<PermissionListResponseDto> {
    const { roleId } = params;

    return await this.getPermissionsCase.execute({ roleId });
  }

  @Put(':roleId/permissions')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.ACCESS_MANAGE)
  @ApiOperation({ summary: 'Replace the permissions of a role; answers them by code' })
  @ApiOkResponse({ type: PermissionListResponseDto })
  @ApiErrorResponses({
    filterStatus: RoleHttpExceptionFilter.STATUS,
    codes: [RoleExceptionCodeEnum.ROLE_NOT_FOUND, RoleExceptionCodeEnum.ROLE_OWN_ACCESS_LOST],
  })
  public async reassignPermissions(
    @Param() params: RoleIdParamDto,
    @Body() request: RoleReassignPermissionsRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<PermissionListResponseDto> {
    const { roleId } = params;
    const { permissionCodes } = request;
    const { id: actorId } = user;

    return await this.reassignPermissionsCase.execute({ roleId, permissionCodes, actorId });
  }
}
