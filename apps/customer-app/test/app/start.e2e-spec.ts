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

  startE2E.production();
  startE2E.limit();
  startE2E.tracing();
  startE2E.refusal();
  startE2E.withoutRedis();
});
