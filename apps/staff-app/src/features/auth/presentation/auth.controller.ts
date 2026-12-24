import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseFilters } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, Public } from '@acme-libs/auth';
import { ApiErrorResponses, ApiOverloadResponse, AuthThrottle } from '@acme-libs/http';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { AuthLoginCase, AuthMeCase } from '../application';
import { AuthExceptionCodeEnum } from '../domain';
import { AuthAccessTokenResponseDto, AuthLoginRequestDto, AuthMeResponseDto } from './dto';
import { AuthHttpExceptionFilter } from './filters/auth-http-exception.filter';

@ApiTags('Auth')
@UseFilters(AuthHttpExceptionFilter)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginCase: AuthLoginCase,
    private readonly meCase: AuthMeCase,
  ) {}

  @Post('login')
  @Public()
  @AuthThrottle()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log in with staff credentials for an access token' })
  @ApiOkResponse({ type: AuthAccessTokenResponseDto })
  @ApiErrorResponses({
    filterStatus: AuthHttpExceptionFilter.STATUS,
    codes: [
      AuthExceptionCodeEnum.AUTH_INVALID_CREDENTIALS,
      AuthExceptionCodeEnum.AUTH_USER_DISABLED,
    ],
  })
  @ApiOverloadResponse()
  public async login(@Body() request: AuthLoginRequestDto): Promise<AuthAccessTokenResponseDto> {
    const { email, password } = request;

    return await this.loginCase.execute({ email, password });
  }

  @Get('me')
  @ApiOperation({ summary: 'Read the authenticated staff user and the roles they hold' })
  @ApiOkResponse({ type: AuthMeResponseDto })
  @ApiErrorResponses({
    filterStatus: AuthHttpExceptionFilter.STATUS,
    codes: [AuthExceptionCodeEnum.AUTH_USER_NOT_FOUND],
  })
  public async me(@CurrentUser() user: IAuthCurrentUserView): Promise<AuthMeResponseDto> {
    const { id } = user;

    return await this.meCase.execute({ userId: id });
  }
}
