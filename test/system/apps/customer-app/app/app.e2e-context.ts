import type { INestApplication } from '@nestjs/common';
import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN } from '@acme-libs/testing';
import { E2EContext } from '@acme-libs/testing';
import { AppModule } from '@acme-customer/app';
import { AppModule as ProcessorAppModule } from '@acme-processor/app';
import type { Maybe } from '@acme-libs/toolkit';

export class AppE2EContext extends E2EContext {
  public get redis(): Redis {
    this.assertInitialized(this._redis);

    return this._redis;
  }

  public get accessTokenAnn(): string {
    this.assertInitialized(this._accessTokenAnn);

    return this._accessTokenAnn;
  }

  private static readonly POLL_INTERVAL_MS = 500;
  private static readonly POLL_ATTEMPTS = 30;

  private _redis: Maybe<Redis>;
  private _accessTokenAnn: Maybe<string>;
  private _processor: Maybe<INestApplication>;

  private get processor(): INestApplication {
    this.assertInitialized(this._processor);

    return this._processor;
  }

  constructor() {
    super(AppModule, AppNameEnum.CUSTOMER_APP, AuthAudienceEnum.CUSTOMER);
  }

  public override async init(): Promise<void> {
    const processorFixture = await AppE2EContext.compile(ProcessorAppModule);

    this._processor = processorFixture.createNestApplication();

    await this.processor.init();
    await super.init();

    this._redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    this._accessTokenAnn = this.jwtService.sign({ sub: '101' });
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
