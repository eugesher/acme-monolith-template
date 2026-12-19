import request from 'supertest';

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
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          CatalogE2EExpected.GET_PRODUCTS_SUCCESS,
        );
      });

      it('should answer the page of the window with the total of every page', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 2, limit: 1 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          CatalogE2EExpected.GET_PRODUCTS_PAGE,
        );
      });

      it('should keep the page in the cache under the key of its window for the TTL', async () => {
        const key = 'acme:catalog:v2:page:1:limit:2';

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 1, limit: 2 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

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

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          CatalogE2EExpected.GET_PRODUCTS_FROM_CACHE,
        );
      });

      it('should refuse a limit of zero with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ limit: 0 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          CatalogE2EExpected.GET_PRODUCTS_ZERO_LIMIT,
        );
      });
    });
  }
}
