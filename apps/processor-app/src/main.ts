import '@acme-libs/observability/tracer/tracer-start';

import { NestFactory } from '@nestjs/core';
import type { NestApplicationOptions } from '@nestjs/common';

import { AppBootstrap, AppHttpAdapter } from '@acme-libs/app';
import { AppNameEnum } from '@acme-libs/kernel';
import { BootstrapLogger } from '@acme-libs/observability';
import { AppModule } from '@acme-processor/app';

void (async () => {
  const appName = AppNameEnum.PROCESSOR_APP;
  const logger = BootstrapLogger.setup(appName);
  const options: NestApplicationOptions = { bufferLogs: true };

  try {
    const httpAdapter = AppHttpAdapter.create(appName);
    const app = await NestFactory.create(AppModule, httpAdapter, options);
    const bootstrap = AppBootstrap.create(app, appName);

    await bootstrap.execute();
  } catch (error) {
    logger.error(error, `${appName} bootstrap error`);

    process.exit(1);
  }
})();
