import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { ThrottlerStorage } from '@nestjs/throttler';

import { RedisConfigHelper } from '@acme-libs/config';
import type { AppNameEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

import { THROTTLE_APP_NAME_TOKEN } from './throttle-app-name.token';

@Injectable()
export class ThrottleRedisStorage implements ThrottlerStorage, OnApplicationShutdown {
  private static readonly KEY_PREFIX = 'throttle:';
  private static readonly INCREMENT_SCRIPT = [
    "local hits = redis.call('INCR', KEYS[1])",
    "if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
    "return { hits, redis.call('PTTL', KEYS[1]) }",
  ].join('\n');

  private shutdown: Maybe<Promise<void>>;
  private readonly redis: Redis;

  constructor(
    config: ConfigService,
    @Inject(THROTTLE_APP_NAME_TOKEN)
    private readonly appName: AppNameEnum,
    @InjectPinoLogger(ThrottleRedisStorage.name)
    private readonly logger: PinoLogger,
  ) {
    const options = RedisConfigHelper.failFast(config);

    this.redis = new Redis(options);
    this.redis.on('error', (error: Error) => {
      this.logger.warn(
        { err: error },
        'Redis connection error, requests pass unlimited until it reconnects',
      );
    });
  }

  public async increment(
    key: string,
    ttl: number,
    limit: number,
  ): ReturnType<ThrottlerStorage['increment']> {
    try {
      const evalReply = await this.redis.eval(
        ThrottleRedisStorage.INCREMENT_SCRIPT,
        1,
        `${ThrottleRedisStorage.KEY_PREFIX}${this.appName}:${key}`,
        ttl,
      );
      const [totalHits, ttlMs] = evalReply as [number, number];
      const timeToExpire = Math.ceil(ttlMs / 1000);
      const isBlocked = totalHits > limit;

      return {
        totalHits,
        timeToExpire,
        isBlocked,
        timeToBlockExpire: isBlocked ? timeToExpire : 0,
      };
    } catch (error) {
      this.logger.warn(
        { err: error },
        'Throttle counter is unavailable, the request passes unlimited',
      );

      return { totalHits: 0, timeToExpire: 0, isBlocked: false, timeToBlockExpire: 0 };
    }
  }

  public async onApplicationShutdown(): Promise<void> {
    this.shutdown ??= this.closeConnection();

    await this.shutdown;
  }

  private async closeConnection(): Promise<void> {
    if (this.redis.status === 'end') {
      return;
    }

    if (this.redis.status === 'ready') {
      await this.redis.quit();

      return;
    }

    this.redis.disconnect();
  }
}
