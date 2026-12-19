import { HealthE2E } from '@acme-libs/testing';

import {
  IdempotencyPurgeE2E,
  LedgerAppendE2E,
  ProductSoldOutArchiveE2E,
  ProductStockPostSubtractE2E,
} from '../processors';
import { AppE2EContext } from './app.e2e-context';

describe('App', () => {
  jest.setTimeout(90000);

  const ctx = new AppE2EContext();

  const healthE2E = HealthE2E.of(ctx);
  const ledgerAppendE2E = LedgerAppendE2E.of(ctx);
  const idempotencyPurgeE2E = IdempotencyPurgeE2E.of(ctx);
  const productSoldOutArchiveE2E = ProductSoldOutArchiveE2E.of(ctx);
  const productStockPostSubtractE2E = ProductStockPostSubtractE2E.of(ctx);

  beforeAll(async () => {
    await ctx.init();
  });

  afterEach(() => {
    expect(ctx.extractRootLoggerWarnCalls()).toEqual([]);
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('should describe no answer whose body is an array at the top level', () => {
    expect(ctx.arrayResponses()).toEqual([]);
  });

  it('should run in America/New_York, the time zone of the e2e config', () => {
    expect(ctx.timeZone()).toEqual({ name: 'America/New_York', offsetsInMinutes: [300, 240] });
  });

  it('should mount the health routes alone', () => {
    expect(ctx.mountedRoutes()).toEqual(['GET /api/health', 'GET /api/health/ready']);
  });

  describe('Health', () => {
    healthE2E.liveness();
    healthE2E.readiness();
  });

  describe('LedgerAppend', () => {
    ledgerAppendE2E.process();
  });

  describe('IdempotencyPurge', () => {
    idempotencyPurgeE2E.onApplicationBootstrap();
    idempotencyPurgeE2E.process();
  });

  describe('ProductStockPostSubtract', () => {
    productStockPostSubtractE2E.process();
  });

  describe('ProductSoldOutArchive', () => {
    productSoldOutArchiveE2E.onApplicationBootstrap();
    productSoldOutArchiveE2E.process();
  });
});
