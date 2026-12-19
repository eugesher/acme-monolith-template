import type { Redis } from 'ioredis';

import { AppNameEnum, AuthAudienceEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN } from '@acme-libs/testing';
import { AppModule } from '@acme-customer/app';
import type { Maybe } from '@acme-libs/toolkit';

import { SystemE2EContext } from '../../../support/system.e2e-context';

export class AppE2EContext extends SystemE2EContext {
  private _redis: Maybe<Redis>;
  private _accessTokenAnn: Maybe<string>;

  public get redis(): Redis {
    this.assertInitialized(this._redis);

    return this._redis;
  }

  public get accessTokenAnn(): string {
    this.assertInitialized(this._accessTokenAnn);

    return this._accessTokenAnn;
  }

  constructor() {
    super(AppModule, AppNameEnum.CUSTOMER_APP, AuthAudienceEnum.CUSTOMER);
  }

  public override async init(): Promise<void> {
    await super.init();

    this._redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    this._accessTokenAnn = this.jwtService.sign({ sub: '101' });
  }
}
