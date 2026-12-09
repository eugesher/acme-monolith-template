import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplication } from '@nestjs/common';
import type { Queue } from 'bullmq';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { E2EContext } from '@acme-libs/testing';
import { LedgerAppendQueue } from '@acme-core/queues';
import { AppModule as ProcessorAppModule } from '@acme-processor/app';
import { AppModule } from '@acme-staff/app';
import type { Maybe } from '@acme-libs/toolkit';
import type { ILedgerAppendProcessorPayload } from '@acme-core/contracts/ledger';

export class AppE2EContext extends E2EContext {
  public get ledgerAppendQueue(): Queue<ILedgerAppendProcessorPayload> {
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

  private static readonly POLL_INTERVAL_MS = 500;
  private static readonly POLL_ATTEMPTS = 30;

  private _ledgerAppendQueue: Maybe<Queue<ILedgerAppendProcessorPayload>>;
  private _accessTokenAsAdmin: Maybe<string>;
  private _accessTokenAsEditor: Maybe<string>;
  private _processor: Maybe<INestApplication>;

  private get processor(): INestApplication {
    this.assertInitialized(this._processor);

    return this._processor;
  }

  constructor() {
    super(AppModule, AppNameEnum.STAFF_APP, AuthAudienceEnum.STAFF);
  }

  public override async init(): Promise<void> {
    const processorFixture = await AppE2EContext.compile(ProcessorAppModule);

    this._processor = processorFixture.createNestApplication();

    await this.processor.init();
    await super.init();

    this._ledgerAppendQueue = this.moduleFixture.get<Queue<ILedgerAppendProcessorPayload>>(
      getQueueToken(LedgerAppendQueue.NAME),
    );
    this._accessTokenAsAdmin = this.jwtService.sign({ sub: '1' });
    this._accessTokenAsEditor = this.jwtService.sign({ sub: '2' });
  }

  public override async close(): Promise<void> {
    await this.processor.close();
    await super.close();
  }

  public async pollUntil<T>(read: () => Promise<T>, isDone: (value: T) => boolean): Promise<T> {
    await AppE2EContext.delay();

    let value = await read();

    for (let attempt = 1; attempt < AppE2EContext.POLL_ATTEMPTS && !isDone(value); attempt++) {
      await AppE2EContext.delay();
      value = await read();
    }

    return value;
  }

  private static async delay(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, AppE2EContext.POLL_INTERVAL_MS));
  }
}
