import { PageResponseType } from '@acme-libs/http';

import { LedgerEntryResponseDto } from './ledger-entry.response.dto';

export class LedgerEntryPageResponseDto extends PageResponseType(LedgerEntryResponseDto) {}
