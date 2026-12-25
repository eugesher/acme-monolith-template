import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseFilters,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses } from '@acme-libs/http';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import {
  QueueDeleteFailedJobCase,
  QueueGetFailedJobsCase,
  QueueGetManyCase,
  QueueRetryFailedJobCase,
} from '../application';
import { QueueExceptionCodeEnum } from '../domain';
import {
  QueueFailedJobPageResponseDto,
  QueueGetFailedJobsQueryDto,
  QueueJobParamDto,
  QueueListResponseDto,
  QueueNameParamDto,
} from './dto';
import { QueueHttpExceptionFilter } from './filters/queue-http-exception.filter';

@ApiTags('Queue')
@UseFilters(QueueHttpExceptionFilter)
@Controller('queues')
export class QueueController {
  constructor(
    private readonly getManyCase: QueueGetManyCase,
    private readonly getFailedJobsCase: QueueGetFailedJobsCase,
    private readonly retryFailedJobCase: QueueRetryFailedJobCase,
    private readonly deleteFailedJobCase: QueueDeleteFailedJobCase,
  ) {}

  @Get()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.QUEUE_READ)
  @ApiOperation({ summary: 'List the queues with the counts of their jobs, by name' })
  @ApiOkResponse({ type: QueueListResponseDto })
  public async getMany(): Promise<QueueListResponseDto> {
    return await this.getManyCase.execute();
  }

  @Get(':queueName/jobs/failed')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.QUEUE_READ)
  @ApiOperation({ summary: 'List the failed jobs of a queue, the latest failure first' })
  @ApiOkResponse({ type: QueueFailedJobPageResponseDto })
  public async getFailedJobs(
    @Param() params: QueueNameParamDto,
    @Query() query: QueueGetFailedJobsQueryDto,
  ): Promise<QueueFailedJobPageResponseDto> {
    const { queueName } = params;
    const { page, limit } = query;

    return await this.getFailedJobsCase.execute({ queueName, page, limit });
  }

  @Post(':queueName/jobs/failed/:jobId/retry')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.QUEUE_RETRY)
  @ApiOperation({ summary: 'Retry a failed job: return it to its queue' })
  @ApiNoContentResponse()
  @ApiErrorResponses({
    filterStatus: QueueHttpExceptionFilter.STATUS,
    codes: [
      QueueExceptionCodeEnum.QUEUE_JOB_NOT_FOUND,
      QueueExceptionCodeEnum.QUEUE_JOB_NOT_FAILED,
    ],
  })
  public async retryFailedJob(
    @Param() params: QueueJobParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<void> {
    const { queueName, jobId } = params;
    const { id: actorId } = user;

    await this.retryFailedJobCase.execute({ queueName, jobId, actorId });
  }

  @Delete(':queueName/jobs/failed/:jobId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.QUEUE_DELETE)
  @ApiOperation({ summary: 'Delete a failed job' })
  @ApiNoContentResponse()
  @ApiErrorResponses({
    filterStatus: QueueHttpExceptionFilter.STATUS,
    codes: [
      QueueExceptionCodeEnum.QUEUE_JOB_NOT_FOUND,
      QueueExceptionCodeEnum.QUEUE_JOB_NOT_FAILED,
    ],
  })
  public async deleteFailedJob(
    @Param() params: QueueJobParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<void> {
    const { queueName, jobId } = params;
    const { id: actorId } = user;

    await this.deleteFailedJobCase.execute({ queueName, jobId, actorId });
  }
}
