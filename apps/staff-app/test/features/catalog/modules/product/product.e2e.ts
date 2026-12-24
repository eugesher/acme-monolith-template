import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';
import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { ProductE2EExpected } from './product.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

interface IProductE2ERow {
  id: string;
  status: string;
  version?: number;
  quantity?: number;
}

export class ProductE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductE2E {
    return new ProductE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/catalog/products', () => {
      it('should list the catalog, newest first', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should list only the products that carry the tag', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ tagId: '300' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_MANY_BY_TAG);
        expect(changed).toEqual({});
      });

      it('should answer an empty page for a tag no product carries', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ tagId: '302' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_MANY_UNUSED_TAG);
        expect(changed).toEqual({});
      });

      it('should answer the page window it was asked for', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 2, limit: 3 })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const { data, ...window } = response.body as { data: { id: string }[] };

        expect({
          response: { status: response.status, body: { ...window, ids: data.map(({ id }) => id) } },
        }).toEqual(ProductE2EExpected.GET_MANY_SECOND_PAGE);
        expect(changed).toEqual({});
      });

      it('should refuse a page of zero, a limit above 100 and a malformed tag with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products')
          .query({ page: 0, limit: 101, tagId: 'fragile' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_MANY_INVALID_QUERY);
        expect(changed).toEqual({});
      });
    });
  }

  public getOne(): void {
    describe('GET /api/catalog/products/:productId', () => {
      it('should read a product', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/102')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_ONE_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer an unknown product with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/999')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_ONE_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it('should refuse a query parameter the route does not take with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/102')
          .query({ expand: 'tags' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_ONE_UNKNOWN_QUERY);
        expect(changed).toEqual({});
      });

      it('should refuse a product id that is not a number with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/first')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_ONE_MALFORMED_ID);
        expect(changed).toEqual({});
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
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000014')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'E2E-0001', name: 'Created product' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        expect(productData[0].id).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(
          `product-created:${response.body.id}`,
        );
      });

      it('should refuse a taken sku with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'SKU-0001', name: 'Taken sku' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id, name FROM product WHERE sku = ?',
          ['SKU-0001'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.CREATE_SKU_TAKEN);
        expect(changed).toEqual({});
      });

      it('should refuse a name of spaces with 400 from validation and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'E2E-0002', name: '   ' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id FROM product WHERE sku = ?',
          ['E2E-0002'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.CREATE_BLANK_NAME);
        expect(changed).toEqual({});
      });

      it('should refuse a body that is not valid JSON with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .set('Content-Type', 'application/json')
          .send('{"sku": "SKU-0900",');

        const changed = await this.ctx.changedSince(arrangedState);
        const rootLoggerWarnCalls = this.ctx.extractRootLoggerWarnCalls();

        expect({
          response: { status: response.status, body: response.body },
          state: { rootLoggerWarnCalls },
        }).toEqual(ProductE2EExpected.CREATE_INVALID_JSON);
        expect(changed).toEqual({});
      });

      it('should refuse a sku in lower case with 400 from validation and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'e2e-0003', name: 'Lower case sku' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id FROM product WHERE sku = ?',
          ['e2e-0003'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.CREATE_LOWER_CASE_SKU);
        expect(changed).toEqual({});
      });

      it('should create a product with a name of 200 characters of two code units each', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'E2E-0004', name: '🎁'.repeat(200) });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT name, status, version FROM product WHERE sku = ?',
          ['E2E-0004'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: { name: response.body.name } },
          state: {
            database: { product: productData },
            queues: {
              ledgerAppend: ledgerAppendQueueData.map(({ action, payload }) => ({
                action,
                payload,
              })),
            },
          },
        }).toEqual(ProductE2EExpected.CREATE_NAME_OF_WIDE_CHARACTERS);
        expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
      });

      it('should let one of two simultaneous creations of one sku through and refuse the other with 409', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const createProduct = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/catalog/products')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ sku: 'E2E-0005', name: 'Raced sku' });

        try {
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([createProduct(), createProduct()]);

          const changed = await this.ctx.changedSince(arrangedState);
          const productData = await this.ctx.dataSource.query(
            'SELECT sku, name, status, version FROM product WHERE sku = ?',
            ['E2E-0005'],
          );
          const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
            LedgerAppendQueue.NAME,
          );

          expect({
            responses: responses
              .toSorted((left, right) => left.status - right.status)
              .map(({ status, body }) => ({ status, code: body.code })),
            state: {
              database: { product: productData },
              queues: { ledgerAppend: ledgerAppendQueueData.map(({ payload }) => payload) },
            },
          }).toEqual(ProductE2EExpected.CREATE_CONCURRENT);
          expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM product WHERE sku = ?', ['E2E-0005']);
        }
      });

      it('should create the draft while the queue of the ledger refuses every record', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        try {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutRedisCommands(
            this.ctx.redis,
            ['eval', 'evalsha'],
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/catalog/products')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ sku: 'E2E-0006', name: 'Product without a ledger record' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const productData = await this.ctx.dataSource.query(
            'SELECT sku, name, status, version FROM product WHERE sku = ?',
            ['E2E-0006'],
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
          }).toEqual(ProductE2EExpected.CREATE_WITHOUT_LEDGER_QUEUE);
          expect(changed).toEqual({ database: ['product'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM product WHERE sku = ?', ['E2E-0006']);
        }
      });

      it('should answer 500 and queue nothing when the product table is missing', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.withoutTable(
          this.ctx.dataSource,
          'product',
          async () =>
            await request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
              .send({ sku: 'E2E-0007', name: 'Product without a table' }),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { queues: { ledgerAppend: ledgerAppendQueueData } },
        }).toEqual(ProductE2EExpected.CREATE_TABLE_MISSING);
        expect(changed).toEqual({});
      });

      it.each([
        ['a body of other types', { sku: 7, name: 7 }, ProductE2EExpected.CREATE_OTHER_TYPES],
        [
          'a body of values too long',
          { sku: 'S'.repeat(65), name: 'n'.repeat(256) },
          ProductE2EExpected.CREATE_TOO_LONG,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/catalog/products')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );
    });
  }

  public update(): void {
    describe('PATCH /api/catalog/products/:productId', () => {
      it('should update the name with a quoted If-Match, bump the version and drop the cached customer catalog', async () => {
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/102')
          .set('If-Match', '"1"')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Renamed product' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 102');
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData }, cache: { keys: catalogCacheKeys } },
        }).toEqual(ProductE2EExpected.UPDATE_SUCCESS);
        expect(changed).toEqual({
          database: ['product'],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
      });

      it('should keep the product as is for a body without fields', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({});

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 101');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.UPDATE_EMPTY_BODY);
        expect(changed).toEqual({});
      });

      it('should refuse null as the name with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: null });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.UPDATE_NULL_NAME);
        expect(changed).toEqual({});
      });

      it('should refuse a stale If-Match with 412 and the current version', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .set('If-Match', '0')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Stale update' });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 101');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.UPDATE_STALE_IF_MATCH);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/101')
          .set('If-Match', 'not-a-number')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Malformed update' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.UPDATE_MALFORMED_IF_MATCH);
        expect(changed).toEqual({});
      });

      it('should apply every one of concurrent updates without If-Match', async () => {
        const updateProduct = (name: string) =>
          request(this.ctx.app.getHttpServer())
            .patch('/api/catalog/products/104')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name });
        const arrangedState = await this.ctx.readState();

        const responses = await Promise.all(
          [1, 2, 3, 4, 5].map((index) => updateProduct(`Concurrent update ${index}`)),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id, version FROM product WHERE id = 104',
        );

        expect({
          responses: responses
            .toSorted((left, right) => left.status - right.status)
            .map(({ status }) => ({ status })),
          state: { database: { product: productData } },
        }).toEqual(ProductE2EExpected.UPDATE_CONCURRENT);
        expect(changed).toEqual({ database: ['product'] });
      });

      it('should answer 404 for an unknown product', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/catalog/products/999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Unknown product' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.UPDATE_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it('should take an empty If-Match as an absent one', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/catalog/products/191')
            .set('If-Match', '""')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name: 'Renamed without a version' });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({ response: { status: response.status }, state }).toEqual(
            ProductE2EExpected.UPDATE_EMPTY_IF_MATCH,
          );
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should rename a product to 200 characters of two code units each', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/catalog/products/191')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name: '🎁'.repeat(200) });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: {
              status: response.status,
              body: { name: response.body.name, version: response.body.version },
            },
            state,
          }).toEqual(ProductE2EExpected.UPDATE_NAME_OF_WIDE_CHARACTERS);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should read the product again after another write got ahead and update it', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            '191',
            4,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/catalog/products/191')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ name: 'Renamed on the fifth attempt' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: {
              status: response.status,
              body: { name: response.body.name, version: response.body.version },
            },
            state,
          }).toEqual(ProductE2EExpected.UPDATE_AFTER_CONFLICTS);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should answer 409 with the current version when another write gets ahead of every attempt', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            '191',
            Infinity,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/catalog/products/191')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ name: 'Never renamed' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductE2EExpected.UPDATE_CONFLICT);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should answer 412 without a second attempt when another write gets ahead of a matching If-Match', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            '191',
            1,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/catalog/products/191')
                .set('If-Match', '1')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ name: 'Outrun with a version' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductE2EExpected.UPDATE_OUTRUN_IF_MATCH);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should answer 500 for a stored version of zero and keep the product', async () => {
        await this.withProduct({ id: '191', status: 'draft', version: 0 }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/catalog/products/191')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name: 'Renamed at version zero' });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductE2EExpected.UPDATE_STORED_VERSION_INVALID);
          expect(changed).toEqual({});
        });
      });

      it('should update the product while the cache refuses to drop the customer catalog', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutRedisCommands(
            this.ctx.redis,
            ['unlink'],
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/catalog/products/191')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ name: 'Renamed without the cache' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');
          const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

          expect({
            response: { status: response.status },
            state,
            cache: { keys: catalogCacheKeys },
          }).toEqual(ProductE2EExpected.UPDATE_WITHOUT_CACHE);
          expect(changed).toEqual({ database: ['product'] });
        });
      });
    });
  }

  public archive(): void {
    describe('POST /api/catalog/products/:productId/archive', () => {
      it('should archive, queue one ledger record under the correlation id and drop the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/103/archive')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000015')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({
          database: ['product'],
          queues: ['ledger-append'],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
      });

      it('should keep an archived product as is and queue nothing', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/105/archive')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({});
      });

      it('should refuse a body the action does not take with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/105/archive')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ reason: 'sold out' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.ARCHIVE_UNKNOWN_BODY);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown product', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/999/archive')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.ARCHIVE_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it.each([
        ['a published product', 'active', ProductE2EExpected.ARCHIVE_STALE_IF_MATCH_ACTIVE],
        ['an archived product', 'archived', ProductE2EExpected.ARCHIVE_STALE_IF_MATCH_ARCHIVED],
      ])(
        'should refuse a stale If-Match of %s with 412 and the current version and queue nothing',
        async (_case, status, expected) => {
          await this.withProduct({ id: '191', status, version: 3 }, async () => {
            const arrangedState = await this.ctx.readState();

            const response = await request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products/191/archive')
              .set('If-Match', '2')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

            const changed = await this.ctx.changedSince(arrangedState);
            const state = await this.stateOf('191');

            expect({
              response: { status: response.status, body: response.body },
              state,
            }).toEqual(expected);
            expect(changed).toEqual({});
          });
        },
      );

      it('should archive a draft and name its status in the ledger record', async () => {
        await this.withProduct({ id: '191', status: 'draft' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/catalog/products/191/archive')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({ response: { status: response.status }, state }).toEqual(
            ProductE2EExpected.ARCHIVE_DRAFT,
          );
          expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        });
      });

      it('should archive once for simultaneous requests and queue one ledger record', async () => {
        await this.withProduct({ id: '191', status: 'active' }, async () => {
          const archiveProduct = () =>
            request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products/191/archive')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([
            archiveProduct(),
            archiveProduct(),
            archiveProduct(),
          ]);

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            responses: responses.map(({ status, body }) => ({ status, version: body.version })),
            state,
          }).toEqual(ProductE2EExpected.ARCHIVE_CONCURRENT);
          expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        });
      });

      it('should archive while the queue of the ledger and the cache refuse their commands', async () => {
        await this.withProduct({ id: '191', status: 'active' }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutRedisCommands(
            this.ctx.redis,
            ['eval', 'evalsha', 'unlink', 'scan'],
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/catalog/products/191/archive')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({ response: { status: response.status }, state }).toEqual(
            ProductE2EExpected.ARCHIVE_WITHOUT_REDIS,
          );
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should answer 500 for a stored version of zero and keep the product', async () => {
        await this.withProduct({ id: '191', status: 'active', version: 0 }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/catalog/products/191/archive')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductE2EExpected.ARCHIVE_STORED_VERSION_INVALID);
          expect(changed).toEqual({});
        });
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/1/archive')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .set('If-Match', 'not-a-number');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.ARCHIVE_MALFORMED_IF_MATCH);
        expect(changed).toEqual({});
      });
    });
  }

  public publish(): void {
    describe('POST /api/catalog/products/:productId/publish', () => {
      it('should publish a draft, queue one ledger record under the correlation id and drop the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/101/publish')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000016')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({
          database: ['product'],
          queues: ['ledger-append'],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
      });

      it('should keep a published product as is and queue nothing', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/100/publish')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({});
      });

      it('should publish an archived product again under a ledger record of its new version', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/105/publish')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000017')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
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
            const arrangedState = await this.ctx.readState();

            const response = await publish();

            const changed = await this.ctx.changedSince(arrangedState);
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
            expect(changed).toEqual({});
          } finally {
            await this.ctx.dataSource.query('DELETE FROM product_stock WHERE product_id = 190');
            await this.ctx.dataSource.query('DELETE FROM product WHERE id = 190');
            await this.ctx.redis.del('acme:catalog:v2:page:1:limit:20');
          }
        },
      );

      it('should answer 404 for an unknown product', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/999/publish')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.PUBLISH_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it.each([
        ['a draft', 'draft', ProductE2EExpected.PUBLISH_STALE_IF_MATCH_DRAFT],
        ['a published product', 'active', ProductE2EExpected.PUBLISH_STALE_IF_MATCH_ACTIVE],
      ])(
        'should refuse a stale If-Match of %s with 412 and the current version and queue nothing',
        async (_case, status, expected) => {
          await this.withProduct({ id: '191', status, version: 3, quantity: 1 }, async () => {
            const arrangedState = await this.ctx.readState();

            const response = await request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products/191/publish')
              .set('If-Match', '2')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

            const changed = await this.ctx.changedSince(arrangedState);
            const state = await this.stateOf('191');

            expect({
              response: { status: response.status, body: response.body },
              state,
            }).toEqual(expected);
            expect(changed).toEqual({});
          });
        },
      );

      it('should refuse to publish a product whose movements sum up below zero with 409', async () => {
        await this.withProduct({ id: '191', status: 'draft', quantity: -1 }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/catalog/products/191/publish')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductE2EExpected.PUBLISH_NEGATIVE_STOCK);
          expect(changed).toEqual({});
        });
      });

      it('should publish once for simultaneous requests and queue one ledger record', async () => {
        await this.withProduct({ id: '191', status: 'draft', quantity: 1 }, async () => {
          const publishProduct = () =>
            request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products/191/publish')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([
            publishProduct(),
            publishProduct(),
            publishProduct(),
          ]);

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            responses: responses.map(({ status, body }) => ({ status, version: body.version })),
            state,
          }).toEqual(ProductE2EExpected.PUBLISH_CONCURRENT);
          expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        });
      });

      it('should publish the fresh version when another write gets ahead', async () => {
        await this.withProduct({ id: '191', status: 'draft', quantity: 1 }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.beforeLock(
            '191',
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/catalog/products/191/publish')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: {
              status: response.status,
              body: { status: response.body.status, version: response.body.version },
            },
            state,
          }).toEqual(ProductE2EExpected.PUBLISH_FRESH_VERSION);
          expect(changed).toEqual({ database: ['product'], queues: ['ledger-append'] });
        });
      });

      it('should answer 412 when another write gets ahead of a matching If-Match', async () => {
        await this.withProduct({ id: '191', status: 'draft', quantity: 1 }, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.beforeLock(
            '191',
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/catalog/products/191/publish')
                .set('If-Match', '1')
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('191');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductE2EExpected.PUBLISH_OUTRUN_IF_MATCH);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should answer 500 for a stored version of zero and keep the product', async () => {
        await this.withProduct(
          { id: '191', status: 'draft', version: 0, quantity: 1 },
          async () => {
            const arrangedState = await this.ctx.readState();

            const response = await request(this.ctx.app.getHttpServer())
              .post('/api/catalog/products/191/publish')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

            const changed = await this.ctx.changedSince(arrangedState);
            const state = await this.stateOf('191');

            expect({
              response: { status: response.status, body: response.body },
              state,
            }).toEqual(ProductE2EExpected.PUBLISH_STORED_VERSION_INVALID);
            expect(changed).toEqual({});
          },
        );
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/abc/publish')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.PUBLISH_INVALID_ID);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/1/publish')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .set('If-Match', 'not-a-number');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.PUBLISH_MALFORMED_IF_MATCH);
        expect(changed).toEqual({});
      });
    });
  }

  public getTags(): void {
    describe('GET /api/catalog/products/:productId/tags', () => {
      it('should read the tags of the product, by name', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_TAGS_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer an empty list for a product without tags', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/103/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_TAGS_EMPTY);
        expect(changed).toEqual({});
      });

      it('should answer an unknown product with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/999/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_TAGS_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/abc/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.GET_TAGS_INVALID_ID);
        expect(changed).toEqual({});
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
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/103/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['301', '300', '300'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagSubjectData = await this.ctx.dataSource.query(
          "SELECT tag_id, subject_type, subject_id FROM tag_subject WHERE subject_type = 'product' AND subject_id = 103 ORDER BY tag_id",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag_subject: tagSubjectData } },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_SUCCESS);
        expect(changed).toEqual({ database: ['tag_subject'] });
      });

      it('should replace the tags the product had and clear them with an empty list', async () => {
        const replaceTags = (tagIds: string[]) =>
          request(this.ctx.app.getHttpServer())
            .put('/api/catalog/products/103/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ tagIds });
        await replaceTags(['300', '301']);
        const arrangedState = await this.ctx.readState();

        const response = await replaceTags(['301']);

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({ database: ['tag_subject'] });
      });

      it('should refuse an unknown tag with 422 and keep the tags the product had', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['300', '998', '999'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagsResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { tags: { status: tagsResponse.status, body: tagsResponse.body } },
          },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_UNKNOWN_TAG);
        expect(changed).toEqual({});
      });

      it('should answer an unknown product with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/999/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['300'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it('should keep the tags as they are for the tags the product has', async () => {
        const tagSubjectsOf = async (): Promise<unknown> =>
          await this.ctx.dataSource.query(
            "SELECT tag_id, created_at FROM tag_subject WHERE subject_type = 'product' AND subject_id = 100 ORDER BY tag_id",
          );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/100/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['301', '300'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagSubjectData = await tagSubjectsOf();

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag_subject: tagSubjectData } },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_UNCHANGED);
        expect(changed).toEqual({});
      });

      it('should refuse tags that are not a list of ids with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/103/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['300', 'fragile'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagSubjectData = await this.ctx.dataSource.query(
          "SELECT tag_id FROM tag_subject WHERE subject_type = 'product' AND subject_id = 103",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag_subject: tagSubjectData } },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_MALFORMED_ID);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/catalog/products/abc/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['1'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductE2EExpected.REPLACE_TAGS_INVALID_ID);
        expect(changed).toEqual({});
      });

      it.each([
        ['tags that are not a list', { tagIds: '1' }, ProductE2EExpected.REPLACE_TAGS_NOT_A_LIST],
        [
          'more than 20 tags',
          { tagIds: Array.from({ length: 21 }, (_, index) => String(index + 1)) },
          ProductE2EExpected.REPLACE_TAGS_TOO_MANY,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/catalog/products/1/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );
    });
  }

  private async withProduct<T>(row: IProductE2ERow, work: () => Promise<T>): Promise<T> {
    const { id, status, version = 1, quantity } = row;

    await this.ctx.dataSource.query(
      'INSERT INTO product (id, sku, name, status, version) VALUES (?, ?, ?, ?, ?)',
      [id, `SKU-0${id}`, 'Product of one case', status, version],
    );

    try {
      if (quantity !== undefined) {
        await this.ctx.dataSource.query(
          'INSERT INTO product_stock (product_id, quantity) VALUES (?, ?)',
          [id, quantity],
        );
      }

      await this.ctx.drainQueue(LedgerAppendQueue.NAME);

      return await work();
    } finally {
      await this.ctx.dataSource.query('DELETE FROM product_stock WHERE product_id = ?', [id]);
      await this.ctx.dataSource.query('DELETE FROM product WHERE id = ?', [id]);
      await this.ctx.redis.del('acme:catalog:v2:page:1:limit:20');
    }
  }

  private async outrun<T>(productId: string, times: number, work: () => Promise<T>): Promise<T> {
    let writes = 0;

    return await E2EFaultHelper.beforeStatement(
      {
        dataSource: this.ctx.dataSource,
        pattern: /^UPDATE `product`/,
        action: async () => {
          if (writes < times) {
            writes += 1;
            await this.ctx.dataSource.query(
              'UPDATE product SET version = version + 1 WHERE id = ?',
              [productId],
            );
          }
        },
      },
      work,
    );
  }

  private async beforeLock<T>(productId: string, work: () => Promise<T>): Promise<T> {
    let isDone = false;

    return await E2EFaultHelper.beforeStatement(
      {
        dataSource: this.ctx.dataSource,
        pattern: /^SELECT .* FROM `product` .* FOR UPDATE/,
        action: async () => {
          if (!isDone) {
            isDone = true;
            await this.ctx.dataSource.query(
              'UPDATE product SET version = version + 1 WHERE id = ?',
              [productId],
            );
          }
        },
      },
      work,
    );
  }

  private async stateOf(productId: string): Promise<object> {
    const productData = await this.ctx.dataSource.query(
      'SELECT name, status, version FROM product WHERE id = ?',
      [productId],
    );
    const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
      LedgerAppendQueue.NAME,
    );

    return {
      database: { product: productData },
      queues: {
        ledgerAppend: ledgerAppendQueueData.map(({ operationKey, payload }) => ({
          operationKey,
          payload,
        })),
      },
    };
  }
}
