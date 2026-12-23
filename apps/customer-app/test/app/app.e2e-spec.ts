import { HealthE2E } from '@acme-libs/testing';

import { AuthE2E, CatalogE2E, OrderE2E } from '../features';
import { AppE2EContext } from './app.e2e-context';

describe('App', () => {
  jest.setTimeout(90000);

  const ctx = new AppE2EContext();

  const healthE2E = HealthE2E.of(ctx);
  const authE2E = AuthE2E.of(ctx);
  const catalogE2E = CatalogE2E.of(ctx);
  const orderE2E = OrderE2E.of(ctx);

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

  it('should mount these routes, each behind its access', () => {
    expect(ctx.routeAccess()).toEqual([
      ['POST /api/auth/login', 'public'],
      ['GET /api/auth/me', 'authenticated'],
      ['POST /api/auth/register', 'public'],
      ['GET /api/catalog/products', 'authenticated'],
      ['GET /api/health', 'public'],
      ['GET /api/health/ready', 'public'],
      ['GET /api/orders', 'authenticated'],
      ['POST /api/orders', 'authenticated'],
      ['GET /api/orders/:orderId', 'authenticated'],
    ]);
  });

  it('should refuse every route that is not public without a token with 401', async () => {
    const answers = await ctx.answersOf('', (access) => access !== 'public');

    expect(answers.length).toEqual(5);
    expect(answers.filter(({ status }) => status !== 401)).toEqual([]);
  });

  it('should validate each route with these DTOs of its path, query and body', () => {
    expect(ctx.routeDtos()).toEqual([
      ['POST /api/auth/login', 'AuthLoginRequestDto'],
      ['GET /api/auth/me'],
      ['POST /api/auth/register', 'AuthRegisterRequestDto'],
      ['GET /api/catalog/products', 'CatalogGetProductsQueryDto'],
      ['GET /api/health'],
      ['GET /api/health/ready'],
      ['GET /api/orders', 'OrderGetListQueryDto'],
      ['POST /api/orders', 'OrderPlaceRequestDto'],
      ['GET /api/orders/:orderId', 'OrderIdParamDto'],
    ]);
  });

  describe('Health', () => {
    healthE2E.liveness();
    healthE2E.readiness();
  });

  describe('Auth', () => {
    authE2E.register();
    authE2E.login();
    authE2E.me();
  });

  describe('Catalog', () => {
    catalogE2E.hooks();
    catalogE2E.getProducts();
  });

  describe('Order', () => {
    orderE2E.place();
    orderE2E.getList();
    orderE2E.getDetails();
  });
});
