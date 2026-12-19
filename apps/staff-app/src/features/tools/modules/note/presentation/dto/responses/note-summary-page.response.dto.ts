import { PageResponseType } from '@acme-libs/http';

import { NoteSummaryResponseDto } from './note-summary.response.dto';

export class NoteSummaryPageResponseDto extends PageResponseType(NoteSummaryResponseDto) {}
