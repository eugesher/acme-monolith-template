import type { DynamicModule } from '@nestjs/common';

import type { AppNameEnum } from '@acme-libs/kernel';

import { THROTTLE_APP_NAME_TOKEN } from './throttle-app-name.token';
import { ThrottleRedisStorage } from './throttle-redis.storage';

export class ThrottleStorageSetupModule {
  public static forRoot(appName: AppNameEnum): DynamicModule {
    return {
      module: ThrottleStorageSetupModule,
      exports: [ThrottleRedisStorage],
      providers: [{ provide: THROTTLE_APP_NAME_TOKEN, useValue: appName }, ThrottleRedisStorage],
    };
  }
}
