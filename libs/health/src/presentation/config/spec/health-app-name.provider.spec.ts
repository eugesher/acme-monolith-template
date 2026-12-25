import { AppNameEnum } from '@acme-libs/kernel';

import { HealthAppNameProvider } from '../health-app-name.provider';
import { HEALTH_APP_NAME_TOKEN } from '../tokens/health-app-name.token';

describe('HealthAppNameProvider', () => {
  it('binds the app name to the health lib token', () => {
    const provider = HealthAppNameProvider.provide(AppNameEnum.STAFF_APP);

    expect(provider).toEqual({ provide: HEALTH_APP_NAME_TOKEN, useValue: 'staff-app' });
  });
});
