import type { INestApplication } from '@nestjs/common';

import { E2EContext } from '@acme-libs/testing';
import { AppModule as ProcessorAppModule } from '@acme-processor/app';
import type { Maybe } from '@acme-libs/toolkit';

export abstract class SystemE2EContext extends E2EContext {
  private static readonly POLL_INTERVAL_MS = 500;
  private static readonly POLL_ATTEMPTS = 30;

  private _processor: Maybe<INestApplication>;

  private get processor(): INestApplication {
    this.assertInitialized(this._processor);

    return this._processor;
  }

  public override async init(): Promise<void> {
    const processorFixture = await SystemE2EContext.compile(ProcessorAppModule);

    this._processor = processorFixture.createNestApplication();
    await this.processor.init();
    await super.init();
  }

  public override async close(): Promise<void> {
    await this.processor.close();
    await super.close();
  }

  public async pollUntil<T>(read: () => Promise<T>, isDone: (value: T) => boolean): Promise<T> {
    await SystemE2EContext.delay();

    let value = await read();

    for (let attempt = 1; attempt < SystemE2EContext.POLL_ATTEMPTS && !isDone(value); attempt++) {
      await SystemE2EContext.delay();
      value = await read();
    }

    return value;
  }

  private static async delay(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, SystemE2EContext.POLL_INTERVAL_MS));
  }
}
