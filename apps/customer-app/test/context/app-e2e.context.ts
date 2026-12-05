import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN } from '@acme-libs/testing';
import { AuthE2EContext } from '@acme-libs/testing';
import { AppModule } from '@acme-customer/app';
import type { Maybe } from '@acme-libs/toolkit';

interface IAppE2EState {
  redis: Redis;
  annToken: string;
  bobToken: string;
  carolToken: string;
}

export class AppE2EContext extends AuthE2EContext {
  public get redis(): Redis {
    return this.appE2EState.redis;
  }

  public get annToken(): string {
    return this.appE2EState.annToken;
  }

  public get bobToken(): string {
    return this.appE2EState.bobToken;
  }

  public get carolToken(): string {
    return this.appE2EState.carolToken;
  }

  private _appE2EState: Maybe<IAppE2EState>;

  private get appE2EState(): IAppE2EState {
    if (!this._appE2EState) {
      throw new Error('AppE2EContext is read before init(): use it inside it() and hooks');
    }

    return this._appE2EState;
  }

  constructor() {
    super(AppModule, AppNameEnum.CUSTOMER_APP, AuthAudienceEnum.CUSTOMER);
  }

  public override async init(): Promise<void> {
    await super.init();

    const redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    const annToken = this.jwtService.sign({ sub: '101' });
    const bobToken = this.jwtService.sign({ sub: '102' });
    const carolToken = this.jwtService.sign({ sub: '103' });

    this._appE2EState = { redis, annToken, bobToken, carolToken };
  }
}
