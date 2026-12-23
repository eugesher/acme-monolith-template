import { StartE2E } from '@acme-libs/testing';

import { AppE2EContext } from './app.e2e-context';

describe('Start', () => {
  jest.setTimeout(90000);

  const ctx = new AppE2EContext();

  const startE2E = StartE2E.of(ctx, () => jest.requireActual('../../src/main'));

  beforeAll(async () => {
    await ctx.init();
  });

  afterEach(() => {
    expect(ctx.extractRootLoggerWarnCalls()).toEqual([]);
  });

  afterAll(async () => {
    await ctx.close();
  });

  startE2E.production([
    {
      name: 'a missing table',
      arrange: 'RENAME TABLE staff_user TO staff_user_moved',
      restore: 'RENAME TABLE staff_user_moved TO staff_user',
      path: '/api/auth/login',
      body: { email: 'start-e2e@example.com', password: 'start-e2e-password' },
      error: {
        type: 'QueryFailedError',
        message: 'ER_NO_SUCH_TABLE',
        code: 'ER_NO_SUCH_TABLE',
        errno: 1146,
        sqlState: '42S02',
      },
    },
    {
      name: 'a value out of the range of its column',
      arrange: 'UPDATE product SET version = 2147483647, updated_at = updated_at WHERE id = 100',
      restore: 'UPDATE product SET version = 1, updated_at = updated_at WHERE id = 100',
      path: '/api/catalog/products/100/archive',
      credentials: { email: 'admin@example.com', password: 'admin-password-please-change' },
      error: {
        type: 'QueryFailedError',
        message: 'ER_WARN_DATA_OUT_OF_RANGE on version',
        code: 'ER_WARN_DATA_OUT_OF_RANGE',
        errno: 1264,
        sqlState: '22003',
      },
    },
  ]);
  startE2E.limit();
  startE2E.tracing();
  startE2E.refusal();
  startE2E.withoutRedis();
});
