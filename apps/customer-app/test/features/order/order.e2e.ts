import request from 'supertest';

import { BodyFingerprintHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

import { OrderE2EExpected } from './order.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class OrderE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): OrderE2E {
    return new OrderE2E(ctx);
  }

  public place(): void {
    describe('POST /api/orders', () => {
      it('should place the order with a line and a -1 stock movement per unit, keep the response under the key, enqueue the ledger record and the stock check of its products under the correlation id', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-place-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000003')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100', '100'] });

        const orderData = await this.ctx.dataSource.query('SELECT * FROM `order` WHERE id = ?', [
          response.body.id,
        ]);
        const orderProductData = await this.ctx.dataSource.query(
          'SELECT * FROM order_product WHERE order_id = ? ORDER BY id',
          [response.body.id],
        );
        const productStockData = await this.ctx.dataSource.query(
          'SELECT stock.* FROM product_stock stock JOIN order_product line ON line.id = stock.order_product_id WHERE line.order_id = ? ORDER BY stock.id',
          [response.body.id],
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT * FROM idempotency_key WHERE idempotency_key = ?',
          ['e2e-order-place-key'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );
        const productStockPostSubtractQueueData =
          await this.ctx.extractQueueData<IProductStockPostSubtractQueuePayload>(
            ProductStockPostSubtractQueue.NAME,
          );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: {
              order: orderData,
              order_product: orderProductData,
              product_stock: productStockData,
              idempotency_key: idempotencyKeyData,
            },
            queues: {
              ledgerAppend: ledgerAppendQueueData,
              productStockPostSubtract: productStockPostSubtractQueueData,
            },
          },
        }).toEqual(OrderE2EExpected.PLACE_SUCCESS);
        expect(orderData[0].id).toEqual(response.body.id);
        expect(orderProductData[0].id).toEqual(response.body.orderProducts[0].id);
        expect(orderProductData[1].id).toEqual(response.body.orderProducts[1].id);
        expect(orderProductData[0].order_id).toEqual(response.body.id);
        expect(orderProductData[1].order_id).toEqual(response.body.id);
        expect(productStockData[0].order_product_id).toEqual(response.body.orderProducts[0].id);
        expect(productStockData[1].order_product_id).toEqual(response.body.orderProducts[1].id);
        expect(idempotencyKeyData[0].response_body).toEqual(JSON.stringify(response.body));
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(`order-placed:${response.body.id}`);
        expect(ledgerAppendQueueData[0].payload).toHaveProperty(
          'orderProducts.0.id',
          response.body.orderProducts[0].id,
        );
        expect(ledgerAppendQueueData[0].payload).toHaveProperty(
          'orderProducts.1.id',
          response.body.orderProducts[1].id,
        );
      });

      it('should replay the same response for the same key and body without a second order', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const placeOrder = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-replay-key')
            .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
            .send({ productIds: ['100'] });
        const arrangedOrderResponse = await placeOrder();

        const response = await placeOrder();

        const orderData = await this.ctx.dataSource.query(
          'SELECT id, customer_id FROM `order` WHERE customer_id = ? ORDER BY id',
          ['103'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          arranged: {
            orderResponse: {
              status: arrangedOrderResponse.status,
              body: arrangedOrderResponse.body,
            },
          },
          response: { status: response.status, body: response.body },
          state: {
            database: { order: orderData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(OrderE2EExpected.PLACE_REPLAY);
        expect(response.body).toEqual(arrangedOrderResponse.body);
        expect(orderData[0].id).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(`order-placed:${response.body.id}`);
        expect(ledgerAppendQueueData[0].payload).toHaveProperty(
          'orderProducts.0.id',
          response.body.orderProducts[0].id,
        );
      });

      it('should refuse the same key with another body with 422', async () => {
        const placeOrder = (productIds: string[]) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-reuse-key')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send({ productIds });
        await placeOrder(['100']);
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await placeOrder(['103']);

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual(OrderE2EExpected.PLACE_KEY_REUSED);
      });

      it('should place an order of another customer under the same key instead of refusing or replaying it', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-place-key')
          .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
          .send({ productIds: ['100', '100'] });

        const orderData = await this.ctx.dataSource.query(
          'SELECT id, customer_id FROM `order` WHERE id = ?',
          [response.body.id],
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT scope, status FROM idempotency_key WHERE idempotency_key = ? ORDER BY id',
          ['e2e-order-place-key'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { order: orderData, idempotency_key: idempotencyKeyData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(OrderE2EExpected.PLACE_KEY_OF_ANOTHER_CUSTOMER);
        expect(orderData[0].id).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(`order-placed:${response.body.id}`);
        expect(ledgerAppendQueueData[0].payload).toHaveProperty(
          'orderProducts.0.id',
          response.body.orderProducts[0].id,
        );
        expect(ledgerAppendQueueData[0].payload).toHaveProperty(
          'orderProducts.1.id',
          response.body.orderProducts[1].id,
        );
      });

      it('should refuse a placement without a key with 400', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100'] });

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual(OrderE2EExpected.PLACE_KEY_MISSING);
      });

      it('should refuse more units than in stock with 409 and the details, write nothing and release the key', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-stock-key')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100', '106'] });

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT status FROM idempotency_key WHERE idempotency_key = ?',
          ['e2e-order-stock-key'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData, idempotency_key: idempotencyKeyData } },
        }).toEqual(OrderE2EExpected.PLACE_STOCK_INSUFFICIENT);
      });

      it.each([
        ['a draft product', '101', OrderE2EExpected.PLACE_DRAFT_PRODUCT],
        ['an archived product', '105', OrderE2EExpected.PLACE_ARCHIVED_PRODUCT],
        ['an unknown product', '999', OrderE2EExpected.PLACE_UNKNOWN_PRODUCT],
      ])('should refuse %s with 422 and write nothing', async (_, productId, expected) => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', `e2e-order-missing-${productId}`)
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: [productId] });

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual(expected);
      });

      it('should let one of two simultaneous orders for the last units through and refuse the other with 409', async () => {
        const placeOrder = (idempotencyKey: string) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', idempotencyKey)
            .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
            .send({ productIds: ['103', '103'] });

        const responses = await Promise.all([
          placeOrder('e2e-order-race-key-1'),
          placeOrder('e2e-order-race-key-2'),
        ]);

        const [{ quantity }] = await this.ctx.dataSource.query(
          'SELECT SUM(quantity) AS quantity FROM product_stock WHERE product_id = ?',
          ['103'],
        );

        expect({
          responses: responses
            .toSorted((left, right) => left.status - right.status)
            .map(({ status, body }) => ({ status, body })),
          state: { database: { product_stock: { quantity: Number(quantity) } } },
        }).toEqual(OrderE2EExpected.PLACE_LAST_UNITS_RACE);
      });

      it('should refuse a key still in flight with 409 and write nothing', async () => {
        const fingerprint = BodyFingerprintHelper.compute({ productIds: ['100'] });
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );
        await this.ctx.dataSource.query(
          "INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at) VALUES ('customer:101', 'e2e-order-in-flight-key', ?, 'in_flight', NULL, CURRENT_TIMESTAMP)",
          [fingerprint],
        );

        try {
          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-in-flight-key')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send({ productIds: ['100'] });

          const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
            lastId,
          ]);
          const idempotencyKeyData = await this.ctx.dataSource.query(
            'SELECT scope, status, response_body FROM idempotency_key WHERE idempotency_key = ?',
            ['e2e-order-in-flight-key'],
          );

          expect({
            response: {
              status: response.status,
              retryAfter: response.headers['retry-after'],
              body: response.body,
            },
            state: { database: { order: orderData, idempotency_key: idempotencyKeyData } },
          }).toEqual(OrderE2EExpected.PLACE_KEY_IN_FLIGHT);
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM idempotency_key WHERE idempotency_key = 'e2e-order-in-flight-key'",
          );
        }
      });

      it('should place one order for simultaneous requests under one key and replay or refuse the others', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );
        const placeOrder = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-same-key-race')
            .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
            .send({ productIds: ['100'] });

        const responses = await Promise.all([placeOrder(), placeOrder(), placeOrder()]);
        const createdResponses = responses.filter((response) => response.status < 300);
        const refusedResponses = responses.filter((response) => response.status >= 300);

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          responses: {
            created: createdResponses.map(({ status, body }) => ({ status, body })),
            refused: refusedResponses.map(({ status, body }) => ({ status, body })),
          },
          state: { database: { order: orderData } },
        }).toEqual(OrderE2EExpected.PLACE_SAME_KEY_RACE);
        expect(createdResponses.map((response): unknown => response.body)).toEqual(
          expect.arrayOf(createdResponses[0].body),
        );
        expect(orderData[0].id).toEqual(createdResponses[0].body.id);
      });
    });
  }

  public getList(): void {
    describe('GET /api/orders', () => {
      it('should list only the orders of the caller, newest first, without their products', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          OrderE2EExpected.GET_LIST_SUCCESS,
        );
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/orders/:orderId', () => {
      it('should read an order of the caller with a line per unit', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/601')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          OrderE2EExpected.GET_DETAILS_SUCCESS,
        );
      });

      it.each([
        ['the order of another customer', '600', OrderE2EExpected.GET_DETAILS_OF_ANOTHER_CUSTOMER],
        ['an unknown order', '999', OrderE2EExpected.GET_DETAILS_UNKNOWN_ORDER],
      ])('should answer %s with the same 404', async (_, orderId, expected) => {
        const response = await request(this.ctx.app.getHttpServer())
          .get(`/api/orders/${orderId}`)
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(expected);
      });

      it('should refuse an order id that is not a number with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/latest')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          OrderE2EExpected.GET_DETAILS_MALFORMED_ID,
        );
      });
    });
  }
}
