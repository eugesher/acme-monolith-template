import { Injectable } from '@nestjs/common';

import type { ILedgerCoreEnqueueCommand, ILedgerCorePort } from '@acme-core/contracts/ledger';

import { LedgerCoreEnqueueCase } from '../application';

@Injectable()
export class LedgerCoreFacade implements ILedgerCorePort {
  constructor(private readonly enqueueCase: LedgerCoreEnqueueCase) {}

  public async enqueue(command: ILedgerCoreEnqueueCommand): Promise<void> {
    await this.enqueueCase.execute(command);
  }
}
