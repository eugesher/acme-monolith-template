import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN } from '@acme-libs/testing';
import { E2EContext } from '@acme-libs/testing';
import { AppModule } from '@acme-customer/app';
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

  public get accessTokenBob(): string {
    this.assertInitialized(this._accessTokenBob);

    return this._accessTokenBob;
  }

  public get accessTokenCarol(): string {
    this.assertInitialized(this._accessTokenCarol);

    return this._accessTokenCarol;
  }

  private _redis: Maybe<Redis>;
  private _accessTokenAnn: Maybe<string>;
  private _accessTokenBob: Maybe<string>;
  private _accessTokenCarol: Maybe<string>;

  constructor() {
    super(AppModule, AppNameEnum.CUSTOMER_APP, AuthAudienceEnum.CUSTOMER);
  }

  public override async init(): Promise<void> {
    await super.init();

    this._redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    this._accessTokenAnn = this.jwtService.sign({ sub: '101' });
    this._accessTokenBob = this.jwtService.sign({ sub: '102' });
    this._accessTokenCarol = this.jwtService.sign({ sub: '103' });
  }
}
