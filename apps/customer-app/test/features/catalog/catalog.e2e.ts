import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';

import { CatalogE2EExpected } from './catalog.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class CatalogE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): CatalogE2E {
    return new CatalogE2E(ctx);
  }

  public hooks(): void {
    beforeEach(async () => {
      const keys = await this.ctx.redis.keys('acme:catalog:*');

      if (keys.length > 0) {
        await this.ctx.redis.del(...keys);
      }
    });
  }

  public getProducts(): void {
    describe('GET /api/catalog/products', () => {
      it('should list every active product, newest first, whatever its stock', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const catalogCacheValue = await this.cachedPage('acme:catalog:v2:page:1:limit:20');

        expect({
          response: { status: response.status, body: response.body },
          state: { cache: { value: catalogCacheValue } },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_SUCCESS);
        expect(changed).toEqual({ cache: ['acme:catalog:v2:page:1:limit:20'] });
      });

      it('should answer the page of the window with the total of every page', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 2, limit: 1 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const catalogCacheValue = await this.cachedPage('acme:catalog:v2:page:2:limit:1');

        expect({
          response: { status: response.status, body: response.body },
          state: { cache: { value: catalogCacheValue } },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_PAGE);
        expect(changed).toEqual({ cache: ['acme:catalog:v2:page:2:limit:1'] });
      });

      it('should keep the page in the cache under the key of its window for the TTL', async () => {
        const key = 'acme:catalog:v2:page:1:limit:2';
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 1, limit: 2 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');
        const catalogCacheValue = await this.ctx.redis.get(key);
        const catalogCacheTtl = await this.ctx.redis.pttl(key);

        expect({
          response: { status: response.status, body: response.body },
          state: {
            cache: {
              keys: catalogCacheKeys,
              value: JSON.parse(catalogCacheValue ?? 'null'),
              ttl: catalogCacheTtl,
            },
          },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_CACHED);
        expect(changed).toEqual({ cache: ['acme:catalog:v2:page:1:limit:2'] });
        expect(catalogCacheTtl).toBeGreaterThan(55_000);
        expect(catalogCacheTtl).toBeLessThanOrEqual(60_000);
      });

      it('should answer a cached page without reading the database', async () => {
        const cachedPage = {
          page: 1,
          limit: 20,
          count: 1,
          pageCount: 1,
          total: 1,
          data: [{ id: '999', sku: 'SKU-CACHED', name: 'Cached product' }],
        };
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', JSON.stringify(cachedPage));
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_FROM_CACHE);
        expect(changed).toEqual({});
      });

      it('should refuse a limit of zero with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ limit: 0 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_ZERO_LIMIT);
        expect(changed).toEqual({});
      });

      it.each([
        ['reads', ['get']],
        ['writes', ['set']],
      ])(
        'should list the products from the database and cache nothing while the cache refuses %s',
        async (_case, commands) => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutRedisCommands(
            this.ctx.redis,
            commands,
            async () => await this.getFirstPage(),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

          expect({
            response: { status: response.status, body: response.body },
            state: { cache: { keys: catalogCacheKeys } },
          }).toEqual(CatalogE2EExpected.GET_PRODUCTS_WITHOUT_CACHE);
          expect(changed).toEqual({});
        },
      );

      it.each([
        ['is not JSON', '{"page": 1', {}, CatalogE2EExpected.GET_PRODUCTS_BROKEN_CACHE],
        [
          'is null',
          'null',
          { cache: ['acme:catalog:v2:page:1:limit:20'] },
          CatalogE2EExpected.GET_PRODUCTS_NULL_CACHE,
        ],
      ])(
        'should answer from the database when the cached page %s',
        async (_case, value, expectedChanged, expected) => {
          await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', value);
          const arrangedState = await this.ctx.readState();

          const response = await this.getFirstPage();

          const changed = await this.ctx.changedSince(arrangedState);
          const catalogCacheValue = await this.ctx.redis.get('acme:catalog:v2:page:1:limit:20');

          expect({
            response: { status: response.status, body: response.body },
            state: { cache: { value: catalogCacheValue } },
          }).toEqual(expected);
          expect(changed).toEqual(expectedChanged);
        },
      );

      it('should read the database once for simultaneous requests of one page', async () => {
        let reads = 0;
        const arrangedState = await this.ctx.readState();

        const responses = await E2EFaultHelper.beforeStatement(
          {
            dataSource: this.ctx.dataSource,
            pattern: /^SELECT .* FROM `product` .* LIMIT /,
            action: () => {
              reads += 1;

              return Promise.resolve();
            },
          },
          async () =>
            await Promise.all([this.getFirstPage(), this.getFirstPage(), this.getFirstPage()]),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const catalogCacheValue = await this.cachedPage('acme:catalog:v2:page:1:limit:20');

        expect({
          responses: responses.map(({ status, body }) => ({ status, total: body.total })),
          state: { reads, cache: { value: catalogCacheValue } },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_SIMULTANEOUS);
        expect(changed).toEqual({ cache: ['acme:catalog:v2:page:1:limit:20'] });
      });

      it('should answer 500 and cache nothing when the product table is missing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.withoutTable(
          this.ctx.dataSource,
          'product',
          async () => await this.getFirstPage(),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: { cache: { keys: catalogCacheKeys } },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_TABLE_MISSING);
        expect(changed).toEqual({});
      });

      it('should answer an empty page past the last one', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 5, limit: 100 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const catalogCacheValue = await this.cachedPage('acme:catalog:v2:page:5:limit:100');

        expect({
          response: { status: response.status, body: response.body },
          state: { cache: { value: catalogCacheValue } },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_PAST_THE_LAST_PAGE);
        expect(changed).toEqual({ cache: ['acme:catalog:v2:page:5:limit:100'] });
      });

      it('should name every broken rule of the query with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products?page=1001&limit=1.5')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(CatalogE2EExpected.GET_PRODUCTS_INVALID_QUERY);
        expect(changed).toEqual({});
      });
    });
  }

  private async getFirstPage(): Promise<request.Response> {
    return await request(this.ctx.app.getHttpServer())
      .get('/api/catalog/products')
      .auth(this.ctx.accessTokenBob, { type: 'bearer' });
  }

  private async cachedPage(key: string): Promise<unknown> {
    const value = await this.ctx.redis.get(key);

    return JSON.parse(value ?? 'null');
  }
}
