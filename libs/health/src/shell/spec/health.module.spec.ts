import { Global, Module, type INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { LoggerModule, PinoLogger } from 'nestjs-pino';
import { DataSource } from 'typeorm';

import { AppNameEnum } from '@acme-libs/kernel';
import { LoggerPortModule } from '@acme-libs/observability';
import { CACHE_PORT } from '@acme-libs/contracts/cache';

import { HealthController } from '../../presentation';
import { HealthModule } from '../health.module';

describe('HealthModule', () => {
  let context: INestApplicationContext;
  let controller: HealthController;

  beforeEach(async () => {
    @Global()
    @Module({
      exports: [DataSource, CACHE_PORT],
      providers: [
        { provide: DataSource, useValue: { query: () => Promise.resolve([{ 1: '1' }]) } },
        {
          provide: CACHE_PORT,
          useValue: { get: () => Promise.reject(new Error('down')) },
        },
      ],
    })
    class DependenciesModule {}

    @Module({
      imports: [
        LoggerModule.forRoot({ pinoHttp: { level: 'silent' } }),
        LoggerPortModule,
        DependenciesModule,
        HealthModule.forRoot(AppNameEnum.STAFF_APP),
      ],
    })
    class TestModule {}

    context = await NestFactory.createApplicationContext(TestModule, { logger: false });
    controller = context.get(HealthController);
  });

  afterEach(async () => {
    await context.close();
    Object.assign(PinoLogger, { root: undefined });
  });

  it('answers liveness with the deployable it was given', () => {
    const view = controller.liveness();

    expect(view).toEqual({
      status: 'ok',
      app: 'staff-app',
      uptimeMs: expect.any(Number) as number,
    });
  });

  it('answers readiness from the real probes, with 503 while a dependency is down', async () => {
    const status = jest.fn();

    const view = await controller.readiness({ status });

    expect(view).toEqual({
      status: 'not-ready',
      app: 'staff-app',
      dependencies: {
        database: { status: 'ok', latencyMs: expect.any(Number) as number },
        cache: { status: 'error', latencyMs: null },
      },
    });
    expect(status).toHaveBeenCalledWith(503);
  });
});
