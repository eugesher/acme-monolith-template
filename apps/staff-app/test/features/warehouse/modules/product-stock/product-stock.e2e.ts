import request from 'supertest';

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
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/100')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductStockE2EExpected.GET_ONE_SUCCESS,
        );
      });

      it('should answer zero for a product without movements', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/104')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductStockE2EExpected.GET_ONE_WITHOUT_MOVEMENTS,
        );
      });

      it('should answer an unknown product with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/warehouse/product-stocks/999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductStockE2EExpected.GET_ONE_UNKNOWN_PRODUCT,
        );
      });
    });
  }

  public add(): void {
    describe('POST /api/warehouse/product-stocks/:productId/add', () => {
      it('should add the units to a sold-out product, record the key, queue the ledger record under the correlation id and keep the cached customer catalog', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/106/add')
          .set('Idempotency-Key', 'e2e-restock-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000013')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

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
        expect(idempotencyKeyData[0].response_body).toEqual(JSON.stringify(response.body));
        expect(ledgerAppendQueueData[0].operationKey).toEqual(
          `product-restocked:${productStockData[2].id}`,
        );
      });

      it('should restock a draft', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/101/add')
          .set('Idempotency-Key', 'e2e-restock-draft-key')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ quantity: 3 });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductStockE2EExpected.ADD_DRAFT,
        );
      });

      it('should replay the same response for the same key and body without a second movement', async () => {
        const addProductStock = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/100/add')
            .set('Idempotency-Key', 'e2e-restock-replay-key')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ quantity: 2 });
        const arrangedProductStockResponse = await addProductStock();

        const response = await addProductStock();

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

        const response = await addProductStock(4);

        const productStockData = await this.ctx.dataSource.query(
          'SELECT product_id, quantity FROM product_stock WHERE product_id = 102 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { product_stock: productStockData } },
        }).toEqual(ProductStockE2EExpected.ADD_KEY_REUSED);
      });

      it('should restock an archived product and leave it archived', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/105/add')
          .set('Idempotency-Key', 'e2e-restock-archived-key')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id = 105',
        );
        const productStockData = await this.ctx.dataSource.query(
          'SELECT quantity FROM product_stock WHERE product_id = 105 ORDER BY id',
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product: productData, product_stock: productStockData },
            queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
          },
        }).toEqual(ProductStockE2EExpected.ADD_ARCHIVED_PRODUCT);
      });

      it('should answer an unknown product with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/999/add')
          .set('Idempotency-Key', 'e2e-restock-missing-999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductStockE2EExpected.ADD_UNKNOWN_PRODUCT,
        );
      });

      it('should refuse a restock without a key with 400', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/100/add')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          ProductStockE2EExpected.ADD_KEY_MISSING,
        );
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
          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/warehouse/product-stocks/100/add')
            .set('Idempotency-Key', 'e2e-restock-in-flight-key')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ quantity: 5 });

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
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM idempotency_key WHERE idempotency_key = 'e2e-restock-in-flight-key'",
          );
        }
      });
    });
  }
}
