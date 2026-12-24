import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseFilters } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, Public } from '@acme-libs/auth';
import { ApiErrorResponses, ApiOverloadResponse, AuthThrottle } from '@acme-libs/http';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { AuthLoginCase, AuthRegisterCase } from '../application';
import { AuthExceptionCodeEnum } from '../domain';
import {
  AuthAccessTokenResponseDto,
  AuthLoginRequestDto,
  AuthRegisterRequestDto,
  CustomerResponseDto,
} from './dto';
import { AuthHttpExceptionFilter } from './filters/auth-http-exception.filter';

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
  @ApiOperation({ summary: 'Register as a customer; log in afterwards for a token' })
  @ApiCreatedResponse({ type: CustomerResponseDto })
  @ApiErrorResponses({
    filterStatus: AuthHttpExceptionFilter.STATUS,
    codes: [
      AuthExceptionCodeEnum.AUTH_EMAIL_INVALID,
      AuthExceptionCodeEnum.AUTH_PASSWORD_TOO_WEAK,
      AuthExceptionCodeEnum.AUTH_EMAIL_TAKEN,
    ],
  })
  @ApiOverloadResponse()
  public async register(@Body() request: AuthRegisterRequestDto): Promise<CustomerResponseDto> {
    const { email, password } = request;

    return await this.registerCase.execute({ email, password });
  }

  @Post('login')
  @Public()
  @AuthThrottle()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log in with customer credentials for an access token' })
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
  @ApiOperation({ summary: 'Read the authenticated customer, as the guards resolved them' })
  @ApiOkResponse({ type: CustomerResponseDto })
  public me(@CurrentUser() user: IAuthCurrentUserView): CustomerResponseDto {
    const { id, email } = user;

    return { id, email };
  }
}
