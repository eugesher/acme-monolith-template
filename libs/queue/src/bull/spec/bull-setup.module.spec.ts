import { getSharedConfigToken } from '@nestjs/bullmq';
import { Global, Module, type INestApplicationContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { BullSetupModule } from '../bull-setup.module';

describe('BullSetupModule', () => {
  let app: INestApplicationContext;

  beforeEach(async () => {
    @Global()
    @Module({
      exports: [ConfigService],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) =>
              ({
                REDIS_HOST: '127.0.0.1',
                REDIS_PORT: 1,
                REDIS_PASSWORD: 'password',
                REDIS_TLS_CA: '',
                QUEUE_PREFIX: 'acme:queue',
              })[key],
          },
        },
      ],
    })
    class ConfigStubModule {}

    @Module({ imports: [ConfigStubModule, BullSetupModule.forRoot()] })
    class RootModule {}

    app = await NestFactory.createApplicationContext(RootModule, { logger: false });
  });

  afterEach(async () => {
    await app.close();
  });

  it('gives every queue the Redis of REDIS_*, the prefix of QUEUE_PREFIX and three attempts with a growing pause', () => {
    expect(app.get(getSharedConfigToken())).toEqual({
      connection: { host: '127.0.0.1', port: 1, password: 'password', tls: undefined },
      prefix: 'acme:queue',
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: true,
      },
    });
  });
});
