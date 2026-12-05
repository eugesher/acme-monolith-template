import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN } from '@acme-libs/testing';
import { E2EContext } from '@acme-libs/testing';
import { AppModule } from '@acme-customer/app';
import type { Maybe } from '@acme-libs/toolkit';

interface IAppE2EState {
  redis: Redis;
  accessTokenAnn: string;
  accessTokenBob: string;
  accessTokenCarol: string;
}

export class AppE2EContext extends E2EContext {
  public get redis(): Redis {
    return this.appE2EState.redis;
  }

  public get accessTokenAnn(): string {
    return this.appE2EState.accessTokenAnn;
  }

  public get accessTokenBob(): string {
    return this.appE2EState.accessTokenBob;
  }

  public get accessTokenCarol(): string {
    return this.appE2EState.accessTokenCarol;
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
    const accessTokenAnn = this.jwtService.sign({ sub: '101' });
    const accessTokenBob = this.jwtService.sign({ sub: '102' });
    const accessTokenCarol = this.jwtService.sign({ sub: '103' });

    this._appE2EState = { redis, accessTokenAnn, accessTokenBob, accessTokenCarol };
  }
}
