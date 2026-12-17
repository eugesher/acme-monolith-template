import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseFilters } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, Public } from '@acme-libs/auth';
import { ApiErrorResponses, ApiOverloadResponse, AuthThrottle } from '@acme-libs/http';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { AuthLoginCase, AuthRegisterCase } from '../application';
import { AuthExceptionCodeEnum } from '../domain';
import {
  AuthAccessTokenResponseDto,
  AuthHttpExceptionFilter,
  AuthLoginRequestDto,
  AuthMeResponseDto,
  AuthRegisterRequestDto,
  AuthRegisterResponseDto,
} from '../presentation';

@ApiTags('Auth')
@UseFilters(AuthHttpExceptionFilter)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerCase: AuthRegisterCase,
    private readonly loginCase: AuthLoginCase,
  ) {}

  @Post('register')
  @Public()
  @AuthThrottle()
  @ApiOperation({ summary: 'Sign up as a customer; log in afterwards for a token' })
  @ApiCreatedResponse({ type: AuthRegisterResponseDto })
  @ApiErrorResponses({
    filterStatus: AuthHttpExceptionFilter.STATUS,
    codes: [
      AuthExceptionCodeEnum.AUTH_EMAIL_INVALID,
      AuthExceptionCodeEnum.AUTH_PASSWORD_TOO_WEAK,
      AuthExceptionCodeEnum.AUTH_EMAIL_TAKEN,
    ],
  })
  @ApiOverloadResponse()
  public async register(@Body() request: AuthRegisterRequestDto): Promise<AuthRegisterResponseDto> {
    const { email, password } = request;

    return await this.registerCase.execute({ email, password });
  }

  @Post('login')
  @Public()
  @AuthThrottle()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange credentials for an access token' })
  @ApiOkResponse({ type: AuthAccessTokenResponseDto })
  @ApiErrorResponses({
    filterStatus: AuthHttpExceptionFilter.STATUS,
    codes: [
      AuthExceptionCodeEnum.AUTH_INVALID_CREDENTIALS,
      AuthExceptionCodeEnum.AUTH_USER_INACTIVE,
    ],
  })
  @ApiOverloadResponse()
  public async login(@Body() request: AuthLoginRequestDto): Promise<AuthAccessTokenResponseDto> {
    const { email, password } = request;

    return await this.loginCase.execute({ email, password });
  }

  @Get('me')
  @ApiOperation({ summary: 'The authenticated customer, as the guards resolved them' })
  @ApiOkResponse({ type: AuthMeResponseDto })
  public me(@CurrentUser() user: IAuthCurrentUserView): AuthMeResponseDto {
    const { id, email } = user;

    return { id, email };
  }
}
