import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';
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
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-place-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000003')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100', '100'] });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({
          database: ['idempotency_key', 'order', 'order_product', 'product_stock'],
          queues: ['ledger-append', 'product-stock-post-subtract'],
        });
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
        const arrangedState = await this.ctx.readState();

        const response = await placeOrder();

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({});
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
        const arrangedState = await this.ctx.readState();

        const response = await placeOrder(['103']);

        const changed = await this.ctx.changedSince(arrangedState);
        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual(OrderE2EExpected.PLACE_KEY_REUSED);
        expect(changed).toEqual({});
      });

      it('should place an order of another customer under the same key instead of refusing or replaying it', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-place-key')
          .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
          .send({ productIds: ['100', '100'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const orderData = await this.ctx.dataSource.query(
          'SELECT id, customer_id FROM `order` WHERE id = ?',
          [response.body.id],
        );
        const orderProductData = await this.ctx.dataSource.query(
          'SELECT product_id FROM order_product WHERE order_id = ? ORDER BY id',
          [response.body.id],
        );
        const productStockData = await this.ctx.dataSource.query(
          'SELECT stock.product_id, stock.quantity FROM product_stock stock JOIN order_product line ON line.id = stock.order_product_id WHERE line.order_id = ? ORDER BY stock.id',
          [response.body.id],
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT scope, status FROM idempotency_key WHERE idempotency_key = ? ORDER BY id',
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
        }).toEqual(OrderE2EExpected.PLACE_KEY_OF_ANOTHER_CUSTOMER);
        expect(changed).toEqual({
          database: ['idempotency_key', 'order', 'order_product', 'product_stock'],
          queues: ['ledger-append', 'product-stock-post-subtract'],
        });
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
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual(OrderE2EExpected.PLACE_KEY_MISSING);
        expect(changed).toEqual({});
      });

      it('should refuse more units than in stock with 409 and the details, write nothing and release the key', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-stock-key')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100', '106'] });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({});
      });

      it.each([
        ['a draft product', '101', OrderE2EExpected.PLACE_DRAFT_PRODUCT],
        ['an archived product', '105', OrderE2EExpected.PLACE_ARCHIVED_PRODUCT],
        ['an unknown product', '999', OrderE2EExpected.PLACE_UNKNOWN_PRODUCT],
      ])('should refuse %s with 422 and write nothing', async (_, productId, expected) => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', `e2e-order-missing-${productId}`)
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: [productId] });

        const changed = await this.ctx.changedSince(arrangedState);
        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual(expected);
        expect(changed).toEqual({});
      });

      it('should let one of two simultaneous orders for the last units through and refuse the other with 409', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );
        const placeOrder = (idempotencyKey: string) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', idempotencyKey)
            .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
            .send({ productIds: ['103', '103'] });
        const arrangedState = await this.ctx.readState();

        const responses = await Promise.all([
          placeOrder('e2e-order-race-key-1'),
          placeOrder('e2e-order-race-key-2'),
        ]);

        const changed = await this.ctx.changedSince(arrangedState);
        const state = await this.writesAfter(lastId, 'e2e-order-race-key-%');
        const [{ quantity }] = await this.ctx.dataSource.query(
          'SELECT SUM(quantity) AS quantity FROM product_stock WHERE product_id = ?',
          ['103'],
        );

        expect({
          responses: responses
            .toSorted((left, right) => left.status - right.status)
            .map(({ status, body }) => ({ status, body })),
          state: { ...state, onHand: Number(quantity) },
        }).toEqual(OrderE2EExpected.PLACE_LAST_UNITS_RACE);
        expect(changed).toEqual({
          database: ['idempotency_key', 'order', 'order_product', 'product_stock'],
          queues: ['ledger-append', 'product-stock-post-subtract'],
        });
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
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-in-flight-key')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send({ productIds: ['100'] });

          const changed = await this.ctx.changedSince(arrangedState);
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
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM idempotency_key WHERE idempotency_key = 'e2e-order-in-flight-key'",
          );
        }
      });

      it('should place one order for simultaneous requests under one key and replay or refuse the others', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );
        const placeOrder = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-same-key-race')
            .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
            .send({ productIds: ['100'] });
        const arrangedState = await this.ctx.readState();

        const responses = await Promise.all([placeOrder(), placeOrder(), placeOrder()]);

        const changed = await this.ctx.changedSince(arrangedState);
        const createdResponses = responses.filter((response) => response.status < 300);
        const refusedResponses = responses.filter((response) => response.status >= 300);
        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);
        const state = await this.writesAfter(lastId, 'e2e-order-same-key-race');

        expect({
          responses: {
            created: createdResponses.map(({ status, body }) => ({ status, body })),
            refused: refusedResponses.map(({ status, body }) => ({ status, body })),
          },
          state,
        }).toEqual(OrderE2EExpected.PLACE_SAME_KEY_RACE);
        expect(changed).toEqual({
          database: ['idempotency_key', 'order', 'order_product', 'product_stock'],
          queues: ['ledger-append', 'product-stock-post-subtract'],
        });
        expect(createdResponses.map((response): unknown => response.body)).toEqual(
          expect.arrayOf(createdResponses[0].body),
        );
        expect(orderData[0].id).toEqual(createdResponses[0].body.id);
      });

      it.each([
        ['no products', [], OrderE2EExpected.PLACE_NO_PRODUCTS],
        [
          'more than 100 units',
          Array.from({ length: 101 }, () => '193'),
          OrderE2EExpected.PLACE_TOO_MANY_UNITS,
        ],
        ['a malformed product id', ['first'], OrderE2EExpected.PLACE_MALFORMED_PRODUCT_ID],
      ])(
        'should refuse %s with 400 from validation and record no key',
        async (_case, productIds, expected) => {
          await this.withProduct(100, async () => {
            const arrangedState = await this.ctx.readState();

            const response = await this.placeOrder('invalid', productIds);

            const changed = await this.ctx.changedSince(arrangedState);
            const state = await this.stateOf('invalid');

            expect({
              response: { status: response.status, body: response.body },
              state,
            }).toEqual(expected);
            expect(changed).toEqual({});
          });
        },
      );

      it('should refuse a key longer than 128 characters with 400', async () => {
        await this.withProduct(1, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.placeOrder('k'.repeat(120), ['193']);

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('k'.repeat(120));

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(OrderE2EExpected.PLACE_KEY_TOO_LONG);
          expect(changed).toEqual({});
        });
      });

      it('should place the largest order down to the last unit', async () => {
        await this.withProduct(100, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.placeOrder(
            'largest',
            Array.from({ length: 100 }, () => '193'),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('largest');
          const [{ quantity }] = await this.ctx.dataSource.query(
            'SELECT SUM(quantity) AS quantity FROM product_stock WHERE product_id = 193',
          );

          expect({
            response: {
              status: response.status,
              body: { orderProducts: { length: response.body.orderProducts.length } },
            },
            state: { ...state, onHand: Number(quantity) },
          }).toEqual(OrderE2EExpected.PLACE_LARGEST);
          expect(changed).toEqual({
            database: ['idempotency_key', 'order', 'order_product', 'product_stock'],
            queues: ['ledger-append', 'product-stock-post-subtract'],
          });
        });
      });

      it('should refuse a product that never had a movement with 409 and none available', async () => {
        await this.withProduct(null, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.placeOrder('no-movement', ['193']);

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('no-movement');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(OrderE2EExpected.PLACE_WITHOUT_MOVEMENTS);
          expect(changed).toEqual({});
        });
      });

      it('should refuse a product archived right before the order locks it with 422', async () => {
        await this.withProduct(5, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^SELECT .* FROM `product` .* FOR UPDATE/,
              action: () =>
                this.ctx.dataSource.query(
                  "UPDATE product SET status = 'archived', version = 2 WHERE id = 193",
                ),
            },
            async () => await this.placeOrder('archived-meanwhile', ['193']),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('archived-meanwhile');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(OrderE2EExpected.PLACE_ARCHIVED_MEANWHILE);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should answer 409 when the key it lost to is gone before it reads it', async () => {
        await this.withProduct(5, async () => {
          await this.ctx.dataSource.query(
            "INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at) VALUES ('customer:101', 'e2e-order:vanished', ?, 'in_flight', NULL, CURRENT_TIMESTAMP)",
            [BodyFingerprintHelper.compute({ productIds: ['193'] })],
          );
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^SELECT .* FROM `idempotency_key`/,
              action: () => this.removeKeys(),
            },
            async () => await this.placeOrder('vanished', ['193']),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('vanished');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(OrderE2EExpected.PLACE_KEY_VANISHED);
          expect(changed).toEqual({ database: ['idempotency_key'] });
        });
      });

      it('should answer 500 and roll the order back when the key is purged during the work', async () => {
        await this.withProduct(5, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^UPDATE `idempotency_key`/,
              action: () => this.removeKeys(),
            },
            async () => await this.placeOrder('purged', ['193']),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('purged');

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(OrderE2EExpected.PLACE_KEY_PURGED);
          expect(changed).toEqual({});
        });
      });

      it('should roll back and release the key of a failed order and serve the retry under it', async () => {
        await this.withProduct(5, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutTable(
            this.ctx.dataSource,
            'order_product',
            async () => await this.placeOrder('retried', ['193']),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const failedState = await this.stateOf('retried');
          const retryResponse = await this.placeOrder('retried', ['193']);
          const state = await this.stateOf('retried');

          expect({
            response: { status: response.status, body: response.body },
            state: {
              failed: failedState,
              responses: { retry: { status: retryResponse.status } },
              retried: state,
            },
          }).toEqual(OrderE2EExpected.PLACE_FAILED_THEN_RETRIED);
          expect(changed).toEqual({});
        });
      });

      it('should place the order while the queues refuse every job', async () => {
        await this.withProduct(5, async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.withoutRedisCommands(
            this.ctx.redis,
            ['eval', 'evalsha'],
            async () => await this.placeOrder('no-queue', ['193']),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf('no-queue');

          expect({ response: { status: response.status }, state }).toEqual(
            OrderE2EExpected.PLACE_WITHOUT_QUEUES,
          );
          expect(changed).toEqual({
            database: ['idempotency_key', 'order', 'order_product', 'product_stock'],
          });
        });
      });

      it('should answer within the deadlines of the queues when they hang and keep one ledger record', async () => {
        await this.withProduct(5, async () => {
          await this.ctx.redis.call('CLIENT', 'PAUSE', '20000', 'WRITE');
          const startedAt = Date.now();
          const arrangedState = await this.ctx.readState();
          let response: request.Response;

          const changed = await this.ctx.changedSince(arrangedState);
          try {
            response = await this.placeOrder('hanging-queue', ['193']);
          } finally {
            await this.ctx.redis.call('CLIENT', 'UNPAUSE');
          }

          const durationMs = Date.now() - startedAt;
          const orderData = await this.ordersOfProduct();
          const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
            LedgerAppendQueue.NAME,
          );

          expect({
            response: { status: response.status },
            state: {
              database: { order: orderData },
              queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
            },
          }).toEqual(OrderE2EExpected.PLACE_HANGING_QUEUES);
          expect(changed).toEqual({});
          expect(durationMs).toBeLessThan(10_000);
        });
      });

      it.each([
        ['products that are not a list', { productIds: '1' }, OrderE2EExpected.PLACE_NOT_A_LIST],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-not-a-list')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );

      it('should refuse a product that never had stock with 409 and write nothing', async () => {
        await this.ctx.dataSource.query(
          "INSERT INTO product (id, sku, name, status, version, created_at, updated_at) VALUES (921, 'E2E-NO-STOCK', 'Product without stock', 'active', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-no-stock')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send({ productIds: ['921'] });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(OrderE2EExpected.PLACE_WITHOUT_STOCK);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('DELETE FROM product WHERE id = 921');
        }
      });

      it('should refuse a completed key whose answer is not stored with 409 and write nothing', async () => {
        const fingerprint = BodyFingerprintHelper.compute({ productIds: ['100'] });
        await this.ctx.dataSource.query(
          "INSERT INTO idempotency_key (scope, idempotency_key, request_fingerprint, status, response_body, created_at) VALUES ('customer:101', 'e2e-order-no-answer', ?, 'completed', NULL, CURRENT_TIMESTAMP)",
          [fingerprint],
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-no-answer')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send({ productIds: ['100'] });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(OrderE2EExpected.PLACE_WITHOUT_STORED_ANSWER);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM idempotency_key WHERE idempotency_key = 'e2e-order-no-answer'",
          );
        }
      });
    });
  }

  public getList(): void {
    describe('GET /api/orders', () => {
      it('should list only the orders of the caller, newest first, without their products', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_LIST_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer the asked page of the asked size', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders')
          .query({ page: 2, limit: 1 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_LIST_SECOND_PAGE);
        expect(changed).toEqual({});
      });

      it('should refuse a page of zero and a limit above 100 with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders')
          .query({ page: 0, limit: 101 })
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_LIST_INVALID_PAGE);
        expect(changed).toEqual({});
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/orders/:orderId', () => {
      it('should read an order of the caller with a line per unit', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/601')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_DETAILS_SUCCESS);
        expect(changed).toEqual({});
      });

      it.each([
        ['the order of another customer', '600', OrderE2EExpected.GET_DETAILS_OF_ANOTHER_CUSTOMER],
        ['an unknown order', '999', OrderE2EExpected.GET_DETAILS_UNKNOWN_ORDER],
      ])('should answer %s with the same 404', async (_, orderId, expected) => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get(`/api/orders/${orderId}`)
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(expected);
        expect(changed).toEqual({});
      });

      it('should refuse an order id that is not a number with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/latest')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_DETAILS_MALFORMED_ID);
        expect(changed).toEqual({});
      });
    });
  }

  private async placeOrder(key: string, productIds: string[]): Promise<request.Response> {
    return await request(this.ctx.app.getHttpServer())
      .post('/api/orders')
      .set('Idempotency-Key', `e2e-order:${key}`)
      .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
      .send({ productIds });
  }

  private async withProduct<T>(quantity: number | null, work: () => Promise<T>): Promise<T> {
    await this.ctx.dataSource.query(
      "INSERT INTO product (id, sku, name, status, version) VALUES (193, 'SKU-0193', 'Ordered product', 'active', 1)",
    );

    if (quantity !== null) {
      await this.ctx.dataSource.query(
        'INSERT INTO product_stock (product_id, quantity) VALUES (193, ?)',
        [quantity],
      );
    }

    await this.ctx.drainQueue(LedgerAppendQueue.NAME);
    await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);

    try {
      return await work();
    } finally {
      const orderData: { order_id: string }[] = await this.ctx.dataSource.query(
        'SELECT DISTINCT order_id FROM order_product WHERE product_id = 193',
      );

      await this.removeKeys();
      await this.ctx.dataSource.query('DELETE FROM product_stock WHERE product_id = 193');
      await this.ctx.dataSource.query('DELETE FROM order_product WHERE product_id = 193');

      for (const { order_id: orderId } of orderData) {
        await this.ctx.dataSource.query('DELETE FROM `order` WHERE id = ?', [orderId]);
      }

      await this.ctx.dataSource.query('DELETE FROM product WHERE id = 193');
    }
  }

  private async removeKeys(): Promise<void> {
    await this.ctx.dataSource.query(
      "DELETE FROM idempotency_key WHERE idempotency_key LIKE 'e2e-order:%'",
    );
  }

  private async writesAfter(lastOrderId: string, keyPattern: string): Promise<object> {
    const orderData = await this.ctx.dataSource.query(
      'SELECT customer_id FROM `order` WHERE id > ? ORDER BY id',
      [lastOrderId],
    );
    const orderProductData = await this.ctx.dataSource.query(
      'SELECT product_id FROM order_product WHERE order_id > ? ORDER BY id',
      [lastOrderId],
    );
    const productStockData = await this.ctx.dataSource.query(
      'SELECT stock.product_id, stock.quantity FROM product_stock stock JOIN order_product line ON line.id = stock.order_product_id WHERE line.order_id > ? ORDER BY stock.id',
      [lastOrderId],
    );
    const idempotencyKeyData = await this.ctx.dataSource.query(
      'SELECT scope, status FROM idempotency_key WHERE idempotency_key LIKE ? ORDER BY id',
      [keyPattern],
    );
    const queuesData = await this.takeQueues();

    return {
      database: {
        order: orderData,
        order_product: orderProductData,
        product_stock: productStockData,
        idempotency_key: idempotencyKeyData,
      },
      queues: queuesData,
    };
  }

  private async takeQueues(): Promise<object> {
    const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
      LedgerAppendQueue.NAME,
    );
    const productStockPostSubtractQueueData =
      await this.ctx.extractQueueData<IProductStockPostSubtractQueuePayload>(
        ProductStockPostSubtractQueue.NAME,
      );

    return {
      ledgerAppend: ledgerAppendQueueData.map(({ action }) => action),
      productStockPostSubtract: productStockPostSubtractQueueData.map(
        ({ productIds }) => productIds,
      ),
    };
  }

  private async ordersOfProduct(): Promise<unknown> {
    return await this.ctx.dataSource.query(
      'SELECT `order`.customer_id, order_product.product_id, product_stock.quantity FROM `order` JOIN order_product ON order_product.order_id = `order`.id JOIN product_stock ON product_stock.order_product_id = order_product.id WHERE order_product.product_id = 193 ORDER BY order_product.id',
    );
  }

  private async stateOf(key: string): Promise<object> {
    const orderData = await this.ordersOfProduct();
    const [{ orphans }] = await this.ctx.dataSource.query(
      'SELECT COUNT(*) AS orphans FROM `order` LEFT JOIN order_product ON order_product.order_id = `order`.id WHERE order_product.id IS NULL',
    );
    const idempotencyKeyData = await this.ctx.dataSource.query(
      'SELECT scope, status FROM idempotency_key WHERE idempotency_key = ?',
      [`e2e-order:${key}`],
    );
    const queuesData = await this.takeQueues();

    return {
      database: {
        order: orderData,
        orphans: Number(orphans),
        idempotency_key: idempotencyKeyData,
      },
      queues: queuesData,
    };
  }
}
