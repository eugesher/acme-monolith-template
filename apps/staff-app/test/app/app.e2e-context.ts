import { getQueueToken } from '@nestjs/bullmq';
import { Worker, type Job, type Queue } from 'bullmq';
import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN, E2EContext } from '@acme-libs/testing';
import { LedgerAppendQueue } from '@acme-core/queues';
import { AppModule } from '@acme-staff/app';
import type { Maybe } from '@acme-libs/toolkit';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

export class AppE2EContext extends E2EContext {
  public get redis(): Redis {
    this.assertInitialized(this._redis);

    return this._redis;
  }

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

  public get accessTokenAsViewer(): string {
    this.assertInitialized(this._accessTokenAsViewer);

    return this._accessTokenAsViewer;
  }

  private _redis: Maybe<Redis>;
  private _ledgerAppendQueue: Maybe<Queue<ILedgerAppendQueuePayload>>;
  private _accessTokenAsAdmin: Maybe<string>;
  private _accessTokenAsEditor: Maybe<string>;
  private _accessTokenAsViewer: Maybe<string>;
  private _failingWorker: Maybe<Worker<ILedgerAppendQueuePayload>>;

  private get failingWorker(): Worker<ILedgerAppendQueuePayload> {
    this.assertInitialized(this._failingWorker);

    return this._failingWorker;
  }

  constructor() {
    super(AppModule, AppNameEnum.STAFF_APP, AuthAudienceEnum.STAFF);
  }

  public override async init(): Promise<void> {
    await super.init();

    this._redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    this._ledgerAppendQueue = this.moduleFixture.get<Queue<ILedgerAppendQueuePayload>>(
      getQueueToken(LedgerAppendQueue.NAME),
    );

    const { connection, prefix } = this.ledgerAppendQueue.opts;

    this._failingWorker = new Worker<ILedgerAppendQueuePayload>(LedgerAppendQueue.NAME, null, {
      connection,
      prefix,
    });
    this._accessTokenAsAdmin = this.jwtService.sign({ sub: '1' });
    this._accessTokenAsEditor = this.jwtService.sign({ sub: '2' });
    this._accessTokenAsViewer = this.jwtService.sign({ sub: '3' });
  }

  public override async close(): Promise<void> {
    await this.failingWorker.close();
    await super.close();
  }

  public async failLedgerRecord(
    record: ILedgerAppendQueuePayload,
  ): Promise<Job<ILedgerAppendQueuePayload>> {
    const added = await this.ledgerAppendQueue.add(LedgerAppendQueue.NAME, record, { attempts: 1 });
    const token = 'e2e-failing-worker';
    const job = await this.failingWorker.getNextJob(token);

    if (job.id !== added.id) {
      throw new Error(`Job ${added.id} of queue ${LedgerAppendQueue.NAME} is not the next to fail`);
    }

    await job.moveToFailed(new Error('The e2e case failed the record'), token);

    return job;
  }
}
