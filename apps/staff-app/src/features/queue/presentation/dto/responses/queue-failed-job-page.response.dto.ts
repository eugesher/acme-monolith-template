import { PageResponseType } from '@acme-libs/http';

import { QueueFailedJobResponseDto } from './queue-failed-job.response.dto';

export class QueueFailedJobPageResponseDto extends PageResponseType(QueueFailedJobResponseDto) {}
