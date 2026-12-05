import { HttpStatus } from '@nestjs/common';
import request from 'supertest';

import { BodyFingerprintHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';
import type { ILedgerAppendProcessorPayload } from '@acme-core/contracts/ledger';
import type { IProductStockPostSubtractPayload } from '@acme-core/contracts/product-stock';

import type { AppE2EContext } from '../../context/app-e2e.context';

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
          .send({ productIds: ['100', '100'] })
          .expect(HttpStatus.CREATED);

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
        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);
        const productStockPostSubtractQueueData =
          await this.ctx.extractQueueData<IProductStockPostSubtractPayload>(
            ProductStockPostSubtractQueue.NAME,
          );

        const actual = {
          response: { body: response.body },
          db: {
            order: orderData,
            order_product: orderProductData,
            product_stock: productStockData,
            idempotency_key: idempotencyKeyData,
          },
          ledgerAppendQueue: ledgerAppendQueueData,
          productStockPostSubtractQueue: productStockPostSubtractQueueData,
        };

        expect(actual).toMatchSnapshot({
          response: {
            body: {
              id: expect.any(String),
              createdAt: expect.any(String),
              orderProducts: [{ id: expect.any(String) }, { id: expect.any(String) }],
            },
          },
          db: {
            order: [{ id: expect.any(String), created_at: expect.any(Date) }],
            order_product: [
              { id: expect.any(String), order_id: expect.any(String) },
              { id: expect.any(String), order_id: expect.any(String) },
            ],
            product_stock: [
              {
                id: expect.any(String),
                order_product_id: expect.any(String),
                created_at: expect.any(Date),
              },
              {
                id: expect.any(String),
                order_product_id: expect.any(String),
                created_at: expect.any(Date),
              },
            ],
            idempotency_key: [
              {
                id: expect.any(String),
                response_body: expect.any(String),
                created_at: expect.any(Date),
              },
            ],
          },
          ledgerAppendQueue: [
            {
              operationKey: expect.any(String),
              subjectId: expect.any(String),
              occurredAt: expect.any(String),
              payload: {
                orderProducts: [{ id: expect.any(String) }, { id: expect.any(String) }],
              },
            },
          ],
        });
        expect(actual).toMatchObject({
          db: {
            order: [{ id: response.body.id }],
            order_product: [
              { id: response.body.orderProducts[0].id, order_id: response.body.id },
              { id: response.body.orderProducts[1].id, order_id: response.body.id },
            ],
            product_stock: [
              { order_product_id: response.body.orderProducts[0].id },
              { order_product_id: response.body.orderProducts[1].id },
            ],
          },
          ledgerAppendQueue: [
            {
              operationKey: `order-placed:${response.body.id}`,
              subjectId: response.body.id,
            },
          ],
        });
        expect(JSON.parse(actual.db.idempotency_key[0].response_body)).toEqual(response.body);
      });

      it('should replay the same response for the same key and body without a second order', async () => {
        const firstResponse = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-replay-key')
          .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
          .send({ productIds: ['100'] })
          .expect(HttpStatus.CREATED);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-replay-key')
          .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
          .send({ productIds: ['100'] })
          .expect(HttpStatus.CREATED);

        const orderData = await this.ctx.dataSource.query(
          'SELECT customer_id FROM `order` WHERE customer_id = ? ORDER BY id',
          ['103'],
        );
        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);

        expect(response.body).toEqual(firstResponse.body);
        expect({
          db: { order: orderData },
          ledgerAppendQueue: ledgerAppendQueueData.map((record) => record.action),
        }).toMatchSnapshot();
      });

      it('should refuse the same key with another body with 422', async () => {
        await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-reuse-key')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100'] })
          .expect(HttpStatus.CREATED);

        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-reuse-key')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['103'] })
          .expect(HttpStatus.UNPROCESSABLE_ENTITY);

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { body: response.body },
          db: { order: orderData },
        }).toMatchSnapshot();
      });

      it('should place an order of another customer under the same key instead of refusing or replaying it', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-place-key')
          .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
          .send({ productIds: ['100', '100'] })
          .expect(HttpStatus.CREATED);

        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);

        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);

        const orderData = await this.ctx.dataSource.query(
          'SELECT customer_id FROM `order` WHERE id = ?',
          [response.body.id],
        );
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT scope, status FROM idempotency_key WHERE idempotency_key = ? ORDER BY id',
          ['e2e-order-place-key'],
        );

        expect({
          response: { body: response.body },
          db: { order: orderData, idempotency_key: idempotencyKeyData },
          ledgerAppendQueue: ledgerAppendQueueData.map((record) => record.action),
        }).toMatchSnapshot({
          response: {
            body: {
              id: expect.any(String),
              createdAt: expect.any(String),
              orderProducts: [{ id: expect.any(String) }, { id: expect.any(String) }],
            },
          },
        });
      });

      it('should refuse a placement without a key with 400', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100'] })
          .expect(HttpStatus.BAD_REQUEST);

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { body: response.body },
          db: { order: orderData },
        }).toMatchSnapshot();
      });

      it('should refuse more units than in stock with 409 and the details, write nothing and release the key', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'e2e-order-stock-key')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100', '106'] })
          .expect(HttpStatus.CONFLICT);

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);
        const idempotencyKeyData = await this.ctx.dataSource.query(
          'SELECT status FROM idempotency_key WHERE idempotency_key = ?',
          ['e2e-order-stock-key'],
        );

        expect({
          response: { body: response.body },
          db: { order: orderData, idempotency_key: idempotencyKeyData },
        }).toMatchSnapshot();
      });

      it.each([
        ['a draft product', '101'],
        ['an archived product', '105'],
        ['an unknown product', '999'],
      ])('should refuse %s with 422 and write nothing', async (_, productId) => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM `order`',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', `e2e-order-missing-${productId}`)
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: [productId] })
          .expect(HttpStatus.UNPROCESSABLE_ENTITY);

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { body: response.body },
          db: { order: orderData },
        }).toMatchSnapshot();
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

        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const sortedResponses = responses.toSorted((left, right) => left.status - right.status);
        const [{ quantity }] = await this.ctx.dataSource.query(
          'SELECT SUM(quantity) AS quantity FROM product_stock WHERE product_id = ?',
          ['103'],
        );

        expect({
          responses: sortedResponses.map(({ body, status }) => ({ body, status })),
          db: { product_stock: { quantity: Number(quantity) } },
        }).toMatchSnapshot({
          responses: [
            {
              body: {
                id: expect.any(String),
                createdAt: expect.any(String),
                orderProducts: [{ id: expect.any(String) }, { id: expect.any(String) }],
              },
            },
            {},
          ],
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
          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/orders')
            .set('Idempotency-Key', 'e2e-order-in-flight-key')
            .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
            .send({ productIds: ['100'] })
            .expect(HttpStatus.CONFLICT);

          const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
            lastId,
          ]);
          const idempotencyKeyData = await this.ctx.dataSource.query(
            'SELECT scope, status, response_body FROM idempotency_key WHERE idempotency_key = ?',
            ['e2e-order-in-flight-key'],
          );

          expect({
            response: { body: response.body },
            db: { order: orderData, idempotency_key: idempotencyKeyData },
          }).toMatchSnapshot();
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

        const responses = await Promise.all(
          [1, 2, 3].map(() =>
            request(this.ctx.app.getHttpServer())
              .post('/api/orders')
              .set('Idempotency-Key', 'e2e-order-same-key-race')
              .auth(this.ctx.accessTokenCarol, { type: 'bearer' })
              .send({ productIds: ['100'] }),
          ),
        );

        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);

        const created = responses.filter((response) => response.status < 300);
        const refused = responses.filter((response) => response.status >= 300);
        const orders = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect(orders).toEqual([{ id: created[0].body.id }]);
        expect(created.map((response): unknown => response.body)).toEqual(
          expect.arrayOf(created[0].body),
        );
        expect(refused.map((response): unknown => [response.status, response.body.code])).toEqual(
          expect.arrayOf([HttpStatus.CONFLICT, 'IDEMPOTENT_REQUEST_IN_FLIGHT']),
        );
      });
    });
  }

  public getList(): void {
    describe('GET /api/orders', () => {
      it('should list only the orders of the caller, newest first, without their products', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/orders/:orderId', () => {
      it('should read an order of the caller with a line per unit', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/601')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it.each([
        ['the order of another customer', '600'],
        ['an unknown order', '999'],
      ])('should answer %s with the same 404', async (_, orderId) => {
        const response = await request(this.ctx.app.getHttpServer())
          .get(`/api/orders/${orderId}`)
          .auth(this.ctx.accessTokenBob, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should refuse an order id that is not a number with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/latest')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' })
          .expect(HttpStatus.BAD_REQUEST);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });
    });
  }
}
