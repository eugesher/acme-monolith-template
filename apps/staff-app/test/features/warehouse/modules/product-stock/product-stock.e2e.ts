import request from 'supertest';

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
