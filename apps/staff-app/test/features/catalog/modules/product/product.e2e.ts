import request from 'supertest';

import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { ProductE2EExpected } from './product.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class ProductE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductE2E {
    return new ProductE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/catalog/products', () => {
      it('should list the catalog, newest first', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_MANY_SUCCESS,
        );
      });

      it('should list only the products that carry the tag', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ tagId: '300' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_MANY_BY_TAG,
        );
      });

      it('should answer an empty page for a tag no product carries', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ tagId: '302' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_MANY_UNUSED_TAG,
        );
      });
    });
  }

  public getOne(): void {
    describe('GET /api/catalog/products/:productId', () => {
      it('should read a product', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/102')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_ONE_SUCCESS,
        );
      });

      it('should answer an unknown product with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/999')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_ONE_UNKNOWN_PRODUCT,
        );
      });

      it('should refuse a query parameter the route does not take with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/102')
          .query({ expand: 'tags' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_ONE_UNKNOWN_QUERY,
        );
      });
    });
  }

  public create(): void {
    describe('POST /api/catalog/products', () => {
      it('should create a draft and queue the ledger record under the correlation id', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM product',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000014')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'E2E-0001', name: 'Created product' });

        const productData = await this.ctx.dataSource.query(
          'SELECT * FROM product WHERE id > ? ORDER BY id',
          [lastId],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(ProductE2EExpected.CREATE_SUCCESS);
        expect(productData[0].id).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(
          `product-created:${response.body.id}`,
        );
      });

      it('should refuse a taken sku with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'SKU-0001', name: 'Taken sku' });

        const productData = await this.ctx.dataSource.query(
          'SELECT id, name FROM product WHERE sku = ?',
          ['SKU-0001'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.CREATE_SKU_TAKEN);
      });

      it('should refuse a name of spaces with 400 from validation and write nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'E2E-0002', name: '   ' });

        const productData = await this.ctx.dataSource.query(
          'SELECT id FROM product WHERE sku = ?',
          ['E2E-0002'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.CREATE_BLANK_NAME);
      });

      it('should refuse a body that is not valid JSON with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .set('Content-Type', 'application/json')
          .send('{"sku": "SKU-0900",');

        const rootLoggerWarnCalls = this.ctx.extractRootLoggerWarnCalls();

        expect({
          response: { status: response.status, body: response.body },
          state: { rootLoggerWarnCalls },
        }).toEqual(ProductE2EExpected.CREATE_INVALID_JSON);
      });
    });
  }

  public update(): void {
    describe('PATCH /api/catalog/products/:productId', () => {
      it('should update the name with a quoted If-Match, bump the version and drop the cached customer catalog', async () => {
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/102')
          .set('If-Match', '"1"')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Renamed product' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 102');
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData }, cache: { keys: catalogCacheKeys } },
        }).toEqual(ProductE2EExpected.UPDATE_SUCCESS);
      });

      it('should keep the product as is for a body without fields', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({});

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 101');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.UPDATE_EMPTY_BODY);
      });

      it('should refuse null as the name with 400', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: null });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.UPDATE_NULL_NAME,
        );
      });

      it('should refuse a stale If-Match with 412 and the current version', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .set('If-Match', '0')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Stale update' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 101');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.UPDATE_STALE_IF_MATCH);
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .set('If-Match', 'not-a-number')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Malformed update' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.UPDATE_MALFORMED_IF_MATCH,
        );
      });

      it('should apply every one of concurrent updates without If-Match', async () => {
        const updateProduct = (name: string) =>
          request(this.ctx.app.getHttpServer())
            .patch('/api/catalog/products/104')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name });

        const responses = await Promise.all(
          [1, 2, 3, 4, 5].map((index) => updateProduct(`Concurrent update ${index}`)),
        );

        const productData = await this.ctx.dataSource.query(
          'SELECT id, version FROM product WHERE id = 104',
        );

        expect({
          responses: responses
            .toSorted((left, right) => left.status - right.status)
            .map(({ status }) => ({ status })),
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.UPDATE_CONCURRENT);
      });
    });
  }

  public archive(): void {
    describe('POST /api/catalog/products/:productId/archive', () => {
      it('should archive, queue one ledger record under the correlation id and drop the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/103/archive')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000015')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 103');
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
            cache: { keys: catalogCacheKeys },
          },
        }).toEqual(ProductE2EExpected.ARCHIVE_SUCCESS);
      });

      it('should keep an archived product as is and queue nothing', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/105/archive')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 105');
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(ProductE2EExpected.ARCHIVE_ARCHIVED_PRODUCT);
      });

      it('should refuse a body the action does not take with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/105/archive')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ reason: 'sold out' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.ARCHIVE_UNKNOWN_BODY,
        );
      });
    });
  }

  public publish(): void {
    describe('POST /api/catalog/products/:productId/publish', () => {
      it('should publish a draft, queue one ledger record under the correlation id and drop the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/101/publish')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000016')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 101');
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
            cache: { keys: catalogCacheKeys },
          },
        }).toEqual(ProductE2EExpected.PUBLISH_SUCCESS);
      });

      it('should keep a published product as is and queue nothing', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/100/publish')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 100');
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(ProductE2EExpected.PUBLISH_PUBLISHED_PRODUCT);
      });

      it('should publish an archived product again under a ledger record of its new version', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/105/publish')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000017')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 105');
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(ProductE2EExpected.PUBLISH_ARCHIVED_PRODUCT);
      });

      it.each([
        ['a draft', 'draft', ProductE2EExpected.PUBLISH_OUT_OF_STOCK_DRAFT],
        ['an archived product', 'archived', ProductE2EExpected.PUBLISH_OUT_OF_STOCK_ARCHIVED],
      ])(
        'should refuse to publish %s without stock, change nothing and publish it after a restock',
        async (_case, status, expected) => {
          const publish = () =>
            request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products/190/publish')
              .set('If-Match', '1')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

          await this.ctx.dataSource.query(
            "INSERT INTO product (id, sku, name, status, version) VALUES (190, 'SKU-0190', 'Product without stock', ?, 1)",
            [status],
          );

          try {
            await this.ctx.drainQueue(LedgerAppendQueue.NAME);
            await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');

            const response = await publish();

            const productData = await this.ctx.dataSource.query(
              'SELECT status, version FROM product WHERE id = 190',
            );
            const ledgerAppendQueueData =
              await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(LedgerAppendQueue.NAME);
            const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

            await this.ctx.dataSource.query(
              'INSERT INTO product_stock (product_id, quantity) VALUES (190, 1)',
            );

            const restockedResponse = await publish();

            expect({
              response: { status: response.status, body: response.body },
              state: {
                database: { product: productData },
                queues: { ledgerAppend: ledgerAppendQueueData },
                cache: { keys: catalogCacheKeys },
                responses: {
                  restocked: {
                    status: restockedResponse.status,
                    body: restockedResponse.body,
                  },
                },
              },
            }).toEqual(expected);
          } finally {
            await this.ctx.dataSource.query('DELETE FROM product_stock WHERE product_id = 190');
            await this.ctx.dataSource.query('DELETE FROM product WHERE id = 190');
            await this.ctx.redis.del('acme:catalog:v2:page:1:limit:20');
          }
        },
      );

      it('should answer 404 for an unknown product', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/999/publish')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.PUBLISH_UNKNOWN_PRODUCT,
        );
      });
    });
  }

  public getTags(): void {
    describe('GET /api/catalog/products/:productId/tags', () => {
      it('should read the tags of the product, by name', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_TAGS_SUCCESS,
        );
      });

      it('should answer an empty list for a product without tags', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/103/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_TAGS_EMPTY,
        );
      });

      it('should answer an unknown product with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/999/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.GET_TAGS_UNKNOWN_PRODUCT,
        );
      });
    });
  }

  public replaceTags(): void {
    describe('PUT /api/catalog/products/:productId/tags', () => {
      afterEach(async () => {
        await this.ctx.dataSource.query(
          "DELETE FROM tag_subject WHERE subject_type = 'product' AND subject_id = 103",
        );
      });

      it('should link the tags of the body and answer them by name', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/103/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['301', '300', '300'] });

        const tagSubjectData = await this.ctx.dataSource.query(
          "SELECT tag_id, subject_type, subject_id FROM tag_subject WHERE subject_type = 'product' AND subject_id = 103 ORDER BY tag_id",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag_subject: tagSubjectData } },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_SUCCESS);
      });

      it('should replace the tags the product had and clear them with an empty list', async () => {
        const replaceTags = (tagIds: string[]) =>
          request(this.ctx.app.getHttpServer())
            .put('/api/catalog/products/103/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ tagIds });
        await replaceTags(['300', '301']);

        const response = await replaceTags(['301']);

        const clearedResponse = await replaceTags([]);
        const tagSubjectData = await this.ctx.dataSource.query(
          "SELECT * FROM tag_subject WHERE subject_type = 'product' AND subject_id = 103",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { cleared: { status: clearedResponse.status, body: clearedResponse.body } },
            database: { tag_subject: tagSubjectData },
          },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_REPLACE_AND_CLEAR);
      });

      it('should refuse an unknown tag with 422 and keep the tags the product had', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['300', '998', '999'] });

        const tagsResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { tags: { status: tagsResponse.status, body: tagsResponse.body } },
          },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_UNKNOWN_TAG);
      });

      it('should answer an unknown product with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/999/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['300'] });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductE2EExpected.REPLACE_TAGS_UNKNOWN_PRODUCT,
        );
      });
    });
  }
}
