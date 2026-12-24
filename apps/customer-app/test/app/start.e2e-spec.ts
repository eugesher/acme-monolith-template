import { StartE2E } from '@acme-libs/testing';

import { AppE2EContext } from './app.e2e-context';

const ANN = { email: 'ann@example.com', password: 'ann-password-please-change' };
const CATALOG = { path: '/api/catalog/products', cacheKey: /^acme:catalog:/, credentials: ANN };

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
      arrange: 'RENAME TABLE customer TO customer_moved',
      restore: 'RENAME TABLE customer_moved TO customer',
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
  ]);
  startE2E.limit();
  startE2E.tracing();
  startE2E.tracingOfLog(CATALOG);
  startE2E.tracingOfFailure({ ...CATALOG, table: 'product' });
  startE2E.refusal();
  startE2E.withoutRedis();
});
