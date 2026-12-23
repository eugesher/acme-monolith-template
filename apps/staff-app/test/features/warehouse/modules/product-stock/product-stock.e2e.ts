import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';
import { BodyFingerprintHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { ProductStockE2EExpected } from './product-stock.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class ProductStockE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductStockE2E {
    return new ProductStockE2E(ctx);
  }

  public getOne(): void {
    describe('GET /api/warehouse/product-stocks/:productId', () => {
      it('should answer the sum of the movements of the product', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/100')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.GET_ONE_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer zero for a product without movements', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/104')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.GET_ONE_WITHOUT_MOVEMENTS);
        expect(changed).toEqual({});
      });

      it('should answer an unknown product with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.GET_ONE_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/abc')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.GET_ONE_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public add(): void {
    describe('POST /api/warehouse/product-stocks/:productId/add', () => {
      it('should add the units to a sold-out product, record the key, queue the ledger record under the correlation id and keep the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/106/add')
          .set('Idempotency-Key', 'e2e-restock-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000013')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const changed = await this.ctx.changedSince(arrangedState);
        const productStockData = await this.ctx.dataSource.query(
          'SELECT * FROM product_stock WHERE product_id = 106 ORDER BY id',
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT * FROM idempotency_key WHERE idempotency_key = ? ORDER BY id',
          ['e2e-restock-key'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product_stock: productStockData, idempotency_key: idempotencyKeyData },
            queues: { ledgerAppend: ledgerAppendQueueData },
            cache: { keys: catalogCacheKeys },
          },
        }).toEqual(ProductStockE2EExpected.ADD_SUCCESS);
        expect(changed).toEqual({
          database: ['idempotency_key', 'product_stock'],
          queues: ['ledger-append'],
        });
        expect(idempotencyKeyData[0].response_body).toEqual(JSON.stringify(response.body));
        expect(ledgerAppendQueueData[0].operationKey).toEqual(
          `product-restocked:${productStockData[2].id}`,
        );
      });

      it('should restock a draft', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/101/add')
          .set('Idempotency-Key', 'e2e-restock-draft-key')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ quantity: 3 });

        const changed = await this.ctx.changedSince(arrangedState);
        const productStockData = await this.ctx.dataSource.query(
          'SELECT quantity FROM product_stock WHERE product_id = 101 ORDER BY id',
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT scope, status FROM idempotency_key WHERE idempotency_key = ?',
          ['e2e-restock-draft-key'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product_stock: productStockData, idempotency_key: idempotencyKeyData },
            queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
          },
        }).toEqual(ProductStockE2EExpected.ADD_DRAFT);
        expect(changed).toEqual({
          database: ['idempotency_key', 'product_stock'],
          queues: ['ledger-append'],
        });
      });

      it('should replay the same response for the same key and body without a second movement', async () => {
        const addProductStock = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/100/add')
            .set('Idempotency-Key', 'e2e-restock-replay-key')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ quantity: 2 });
        const arrangedProductStockResponse = await addProductStock();
        const arrangedState = await this.ctx.readState();

        const response = await addProductStock();

        const changed = await this.ctx.changedSince(arrangedState);
        const productStockData = await this.ctx.dataSource.query(
          'SELECT product_id, quantity, order_product_id FROM product_stock WHERE product_id = 100 ORDER BY id',
        );

        expect({
          arranged: {
            productStockResponse: {
              status: arrangedProductStockResponse.status,
              body: arrangedProductStockResponse.body,
            },
          },
          response: { status: response.status, body: response.body },
          state: { database: { product_stock: productStockData } },
        }).toEqual(ProductStockE2EExpected.ADD_REPLAY);
        expect(changed).toEqual({});
        expect(response.body).toEqual(arrangedProductStockResponse.body);
      });

      it('should refuse the same key with another quantity with 422', async () => {
        const addProductStock = (quantity: number) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/102/add')
            .set('Idempotency-Key', 'e2e-restock-reuse-key')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ quantity });
        await addProductStock(1);
        const arrangedState = await this.ctx.readState();

        const response = await addProductStock(4);

        const changed = await this.ctx.changedSince(arrangedState);
        const productStockData = await this.ctx.dataSource.query(
          'SELECT product_id, quantity FROM product_stock WHERE product_id = 102 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product_stock: productStockData } },
        }).toEqual(ProductStockE2EExpected.ADD_KEY_REUSED);
        expect(changed).toEqual({});
      });

      it('should restock an archived product and leave it archived', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/105/add')
          .set('Idempotency-Key', 'e2e-restock-archived-key')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id = 105',
        );
        const productStockData = await this.ctx.dataSource.query(
          'SELECT quantity FROM product_stock WHERE product_id = 105 ORDER BY id',
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT scope, status FROM idempotency_key WHERE idempotency_key = ?',
          ['e2e-restock-archived-key'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: {
              product: productData,
              product_stock: productStockData,
              idempotency_key: idempotencyKeyData,
            },
            queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
          },
        }).toEqual(ProductStockE2EExpected.ADD_ARCHIVED_PRODUCT);
        expect(changed).toEqual({
          database: ['idempotency_key', 'product_stock'],
          queues: ['ledger-append'],
        });
      });

      it('should answer an unknown product with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/999/add')
          .set('Idempotency-Key', 'e2e-restock-missing-999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.ADD_UNKNOWN_PRODUCT);
        expect(changed).toEqual({});
      });

      it('should refuse a restock without a key with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/100/add')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.ADD_KEY_MISSING);
        expect(changed).toEqual({});
      });

      it('should refuse a key still in flight with 409 and add nothing', async () => {
        const fingerprint = BodyFingerprintHelper.compute({ productId: '100', quantity: 5 });
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM product_stock',
        );
        await this.ctx.dataSource.query(
          "INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at) VALUES ('staff:2', 'e2e-restock-in-flight-key', ?, 'in_flight', NULL, CURRENT_TIMESTAMP)",
          [fingerprint],
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/100/add')
            .set('Idempotency-Key', 'e2e-restock-in-flight-key')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ quantity: 5 });

          const changed = await this.ctx.changedSince(arrangedState);
          const productStockData = await this.ctx.dataSource.query(
            'SELECT id FROM product_stock WHERE id > ?',
            [lastId],
          );
          const idempotencyKeyData = await this.ctx.dataSource.query(
            'SELECT scope, status, response_body FROM idempotency_key WHERE idempotency_key = ?',
            ['e2e-restock-in-flight-key'],
          );

          expect({
            response: { status: response.status, body: response.body },
            state: {
              database: { product_stock: productStockData, idempotency_key: idempotencyKeyData },
            },
          }).toEqual(ProductStockE2EExpected.ADD_KEY_IN_FLIGHT);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM idempotency_key WHERE idempotency_key = 'e2e-restock-in-flight-key'",
          );
        }
      });

      it.each([
        ['zero units', { quantity: 0 }, ProductStockE2EExpected.ADD_ZERO],
        [
          'more units than the limit',
          { quantity: 100_001 },
          ProductStockE2EExpected.ADD_ABOVE_LIMIT,
        ],
        ['a part of a unit', { quantity: 1.5 }, ProductStockE2EExpected.ADD_FRACTION],
      ])(
        'should refuse %s with 400 from validation and record no key',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/100/add')
            .set('Idempotency-Key', 'e2e-restock-invalid-key')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('100', 'e2e-restock-invalid-key');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );

      it('should refuse a key longer than 128 characters with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/100/add')
          .set('Idempotency-Key', 'k'.repeat(129))
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.ADD_KEY_TOO_LONG);
        expect(changed).toEqual({});
      });

      it('should take the largest restock under the longest key', async () => {
        await this.withProduct(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/192/add')
            .set('Idempotency-Key', this.keyOf('k'.repeat(116)))
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ quantity: 100_000 });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('192', this.keyOf('k'.repeat(116)));

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductStockE2EExpected.ADD_LARGEST);
          expect(changed).toEqual({
            database: ['idempotency_key', 'product_stock'],
            queues: ['ledger-append'],
          });
        });
      });

      it('should answer 409 to a second request under the key while the first one still works', async () => {
        await this.withProduct(async () => {
          const addProductStock = async () =>
            await request(this.ctx.app.getHttpServer())
              .post('/api/warehouse/product-stocks/192/add')
              .set('Idempotency-Key', this.keyOf('twin'))
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
              .send({ quantity: 5 });
          const twinResponses: request.Response[] = [];
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^INSERT INTO `product_stock`/,
              action: async () => {
                twinResponses.push(await addProductStock());
              },
            },
            addProductStock,
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('192', this.keyOf('twin'));

          expect({
            response: { status: response.status, body: response.body },
            state: {
              ...state,
              responses: {
                twin: twinResponses.map(({ status, body, headers }) => ({
                  status,
                  code: body.code,
                  retryAfter: headers['retry-after'],
                })),
              },
            },
          }).toEqual(ProductStockE2EExpected.ADD_TWIN);
          expect(changed).toEqual({
            database: ['idempotency_key', 'product_stock'],
            queues: ['ledger-append'],
          });
        });
      });

      it('should answer 409 when the key it lost to is gone before it reads it', async () => {
        await this.withProduct(async () => {
          await this.claimKey('vanished');
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^SELECT .* FROM `idempotency_key`/,
              action: () => this.removeKeys(),
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/warehouse/product-stocks/192/add')
                .set('Idempotency-Key', this.keyOf('vanished'))
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ quantity: 5 }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('192', this.keyOf('vanished'));

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductStockE2EExpected.ADD_KEY_VANISHED);
          expect(changed).toEqual({ database: ['idempotency_key'] });
        });
      });

      it('should answer 500 and roll the movement back when the key is purged during the work', async () => {
        await this.withProduct(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^UPDATE `idempotency_key`/,
              action: () => this.removeKeys(),
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/warehouse/product-stocks/192/add')
                .set('Idempotency-Key', this.keyOf('purged'))
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ quantity: 5 }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('192', this.keyOf('purged'));

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductStockE2EExpected.ADD_KEY_PURGED);
          expect(changed).toEqual({});
        });
      });

      it('should release the key of a failed restock and serve the retry under it', async () => {
        await this.withProduct(async () => {
          const addProductStock = async () =>
            await request(this.ctx.app.getHttpServer())
              .post('/api/warehouse/product-stocks/192/add')
              .set('Idempotency-Key', this.keyOf('retried'))
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
              .send({ quantity: 5 });
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutTable(
            this.ctx.dataSource,
            'product_stock',
            addProductStock,
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const failedState = await this.stateOf('192', this.keyOf('retried'));
          const retryResponse = await addProductStock();
          const state = await this.stateOf('192', this.keyOf('retried'));

          expect({
            response: { status: response.status, body: response.body },
            state: {
              failed: failedState,
              responses: { retry: { status: retryResponse.status, body: retryResponse.body } },
              retried: state,
            },
          }).toEqual(ProductStockE2EExpected.ADD_FAILED_THEN_RETRIED);
          expect(changed).toEqual({});
        });
      });

      it('should restock while the queue of the ledger refuses every record', async () => {
        await this.withProduct(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutRedisCommands(
            this.ctx.redis,
            ['eval', 'evalsha'],
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/warehouse/product-stocks/192/add')
                .set('Idempotency-Key', this.keyOf('no-queue'))
                .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
                .send({ quantity: 5 }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('192', this.keyOf('no-queue'));

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(ProductStockE2EExpected.ADD_WITHOUT_LEDGER_QUEUE);
          expect(changed).toEqual({ database: ['idempotency_key', 'product_stock'] });
        });
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/abc/add')
          .set('Idempotency-Key', 'e2e-restock-invalid-id')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 1 });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(ProductStockE2EExpected.ADD_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  private keyOf(name: string): string {
    return `e2e-restock:${name}`;
  }

  private async withProduct<T>(work: () => Promise<T>): Promise<T> {
    await this.ctx.dataSource.query(
      "INSERT INTO product (id, sku, name, status, version) VALUES (192, 'SKU-0192', 'Restocked product', 'draft', 1)",
    );
    await this.ctx.drainQueue(LedgerAppendQueue.NAME);

    try {
      return await work();
    } finally {
      await this.removeKeys();
      await this.ctx.dataSource.query('DELETE FROM product_stock WHERE product_id = 192');
      await this.ctx.dataSource.query('DELETE FROM product WHERE id = 192');
    }
  }

  private async claimKey(name: string): Promise<void> {
    const fingerprint = BodyFingerprintHelper.compute({ productId: '192', quantity: 5 });

    await this.ctx.dataSource.query(
      "INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at) VALUES ('staff:2', ?, ?, 'in_flight', NULL, CURRENT_TIMESTAMP)",
      [this.keyOf(name), fingerprint],
    );
  }

  private async removeKeys(): Promise<void> {
    await this.ctx.dataSource.query(
      "DELETE FROM idempotency_key WHERE idempotency_key LIKE 'e2e-restock:%'",
    );
  }

  private async stateOf(productId: string, key: string): Promise<Record<string, unknown>> {
    const productStockData = await this.ctx.dataSource.query(
      'SELECT quantity FROM product_stock WHERE product_id = ? AND id > 707 AND product_id > 106 ORDER BY id',
      [productId],
    );
    const idempotencyKeyData = await this.ctx.dataSource.query(
      'SELECT scope, status, response_body FROM idempotency_key WHERE idempotency_key = ?',
      [key],
    );
    const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
      LedgerAppendQueue.NAME,
    );

    return {
      database: { product_stock: productStockData, idempotency_key: idempotencyKeyData },
      queues: {
        ledgerAppend: ledgerAppendQueueData.map(({ action, subjectId, payload }) => ({
          action,
          subjectId,
          payload,
        })),
      },
    };
  }
}
