import { Controller, Get, HttpStatus, Inject, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';

import { Public } from '@acme-libs/auth';
import { HealthReadinessStatusEnum, type AppNameEnum } from '@acme-libs/kernel';

import { HealthCheckLivenessCase, HealthCheckReadinessCase } from '../application';
import { HEALTH_APP_NAME_TOKEN } from './config/tokens/health-app-name.token';
import { HealthLivenessResponseDto, HealthReadinessResponseDto } from './dto';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly checkLivenessCase: HealthCheckLivenessCase,
    private readonly checkReadinessCase: HealthCheckReadinessCase,
    @Inject(HEALTH_APP_NAME_TOKEN)
    private readonly appName: AppNameEnum,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Read the liveness: is the process running?' })
  @ApiOkResponse({ type: HealthLivenessResponseDto })
  public liveness(): HealthLivenessResponseDto {
    return this.checkLivenessCase.execute(this.appName);
  }

  @Get('ready')
  @ApiOperation({ summary: 'Read the readiness: can the process serve traffic right now?' })
  @ApiOkResponse({ type: HealthReadinessResponseDto })
  @ApiServiceUnavailableResponse({ type: HealthReadinessResponseDto })
  public async readiness(
    @Res({ passthrough: true }) response: { status(code: HttpStatus): unknown },
  ): Promise<HealthReadinessResponseDto> {
    const readinessView = await this.checkReadinessCase.execute(this.appName);
    const status =
      readinessView.status === HealthReadinessStatusEnum.READY
        ? HttpStatus.OK
        : HttpStatus.SERVICE_UNAVAILABLE;

    response.status(status);

    return readinessView;
  }
}
