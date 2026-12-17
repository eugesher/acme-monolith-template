import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { LedgerAppendQueue } from '@acme-core/queues';
import { AppModule } from '@acme-staff/app';
import type { Maybe } from '@acme-libs/toolkit';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { SystemE2EContext } from '../../../support/system.e2e-context';

export class AppE2EContext extends SystemE2EContext {
  public get ledgerAppendQueue(): Queue<ILedgerAppendQueuePayload> {
    this.assertInitialized(this._ledgerAppendQueue);

    return this._ledgerAppendQueue;
  }

  public get accessTokenAsAdmin(): string {
    this.assertInitialized(this._accessTokenAsAdmin);

    return this._accessTokenAsAdmin;
  }

  public get accessTokenAsEditor(): string {
    this.assertInitialized(this._accessTokenAsEditor);

    return this._accessTokenAsEditor;
  }

  private _ledgerAppendQueue: Maybe<Queue<ILedgerAppendQueuePayload>>;
  private _accessTokenAsAdmin: Maybe<string>;
  private _accessTokenAsEditor: Maybe<string>;

  constructor() {
    super(AppModule, AppNameEnum.STAFF_APP, AuthAudienceEnum.STAFF);
  }

  public override async init(): Promise<void> {
    await super.init();

    this._ledgerAppendQueue = this.moduleFixture.get<Queue<ILedgerAppendQueuePayload>>(
      getQueueToken(LedgerAppendQueue.NAME),
    );
    this._accessTokenAsAdmin = this.jwtService.sign({ sub: '1' });
    this._accessTokenAsEditor = this.jwtService.sign({ sub: '2' });
  }
}
