import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';

import { LedgerGetManyCase } from '../application';
import { LedgerReadRepository } from '../infrastructure';
import { LEDGER_READ_REPOSITORY_PORT } from '../outbound';
import { LedgerController } from '../presentation';

@Module({
  controllers: [LedgerController],
  providers: [
    ApplicationProviderHelper.create(LedgerGetManyCase, [LEDGER_READ_REPOSITORY_PORT]),
    LedgerReadRepository.PROVIDER,
  ],
})
export class LedgerModule {}
