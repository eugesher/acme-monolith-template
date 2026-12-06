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
        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);
        const productStockPostSubtractQueueData =
          await this.ctx.extractQueueData<IProductStockPostSubtractPayload>(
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
        }).toEqual({
          response: {
            status: HttpStatus.CREATED,
            body: {
              id: expect.stringMatching(/^\d+$/),
              createdAt: expect.any(String),
              orderProducts: [
                {
                  id: expect.stringMatching(/^\d+$/),
                  product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
                },
                {
                  id: expect.stringMatching(/^\d+$/),
                  product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
                },
              ],
            },
          },
          state: {
            database: {
              order: [{ id: response.body.id, customer_id: '101', created_at: expect.any(Date) }],
              order_product: [
                {
                  id: response.body.orderProducts[0].id,
                  order_id: response.body.id,
                  product_id: '100',
                },
                {
                  id: response.body.orderProducts[1].id,
                  order_id: response.body.id,
                  product_id: '100',
                },
              ],
              product_stock: [
                {
                  id: expect.stringMatching(/^\d+$/),
                  product_id: '100',
                  order_product_id: response.body.orderProducts[0].id,
                  quantity: -1,
                  created_at: expect.any(Date),
                },
                {
                  id: expect.stringMatching(/^\d+$/),
                  product_id: '100',
                  order_product_id: response.body.orderProducts[1].id,
                  quantity: -1,
                  created_at: expect.any(Date),
                },
              ],
              idempotency_key: [
                {
                  id: expect.stringMatching(/^\d+$/),
                  scope: 'customer:101',
                  idempotency_key: 'e2e-order-place-key',
                  request_fingerprint:
                    'c642d18d849f7f3adf3a79fbb20511eaa1e54d7f5e710bd05857095d606dd502',
                  status: 'completed',
                  response_body: JSON.stringify(response.body),
                  created_at: expect.any(Date),
                },
              ],
            },
            queues: {
              ledgerAppend: [
                {
                  action: 'OrderPlaced',
                  subjectType: 'order',
                  subjectId: response.body.id,
                  operationKey: `order-placed:${response.body.id}`,
                  correlationId: 'e2e00000-0000-4000-8000-000000000003',
                  payload: {
                    customerId: '101',
                    orderProducts: [
                      { id: response.body.orderProducts[0].id, product: { id: '100' } },
                      { id: response.body.orderProducts[1].id, product: { id: '100' } },
                    ],
                  },
                  occurredAt: expect.any(String),
                },
              ],
              productStockPostSubtract: [
                { correlationId: 'e2e00000-0000-4000-8000-000000000003', productIds: ['100'] },
              ],
            },
          },
        });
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
        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);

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
        }).toEqual({
          arranged: {
            orderResponse: {
              status: HttpStatus.CREATED,
              body: {
                id: expect.stringMatching(/^\d+$/),
                createdAt: expect.any(String),
                orderProducts: [
                  {
                    id: expect.stringMatching(/^\d+$/),
                    product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
                  },
                ],
              },
            },
          },
          response: { status: HttpStatus.CREATED, body: arrangedOrderResponse.body },
          state: {
            database: { order: [{ id: arrangedOrderResponse.body.id, customer_id: '103' }] },
            queues: {
              ledgerAppend: [
                {
                  action: 'OrderPlaced',
                  subjectType: 'order',
                  subjectId: arrangedOrderResponse.body.id,
                  operationKey: `order-placed:${arrangedOrderResponse.body.id}`,
                  correlationId: expect.any(String),
                  payload: {
                    customerId: '103',
                    orderProducts: [
                      {
                        id: arrangedOrderResponse.body.orderProducts[0].id,
                        product: { id: '100' },
                      },
                    ],
                  },
                  occurredAt: expect.any(String),
                },
              ],
            },
          },
        });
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
        }).toEqual({
          response: {
            status: HttpStatus.UNPROCESSABLE_ENTITY,
            body: {
              code: 'IDEMPOTENCY_KEY_REUSED',
              details: null,
              message:
                'Idempotency-Key e2e-order-reuse-key was already used with a different request body',
              statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
            },
          },
          state: { database: { order: [] } },
        });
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
        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { order: orderData, idempotency_key: idempotencyKeyData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual({
          response: {
            status: HttpStatus.CREATED,
            body: {
              id: expect.stringMatching(/^\d+$/),
              createdAt: expect.any(String),
              orderProducts: [
                {
                  id: expect.stringMatching(/^\d+$/),
                  product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
                },
                {
                  id: expect.stringMatching(/^\d+$/),
                  product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
                },
              ],
            },
          },
          state: {
            database: {
              order: [{ id: response.body.id, customer_id: '103' }],
              idempotency_key: [
                { scope: 'customer:101', status: 'completed' },
                { scope: 'customer:103', status: 'completed' },
              ],
            },
            queues: {
              ledgerAppend: [
                {
                  action: 'OrderPlaced',
                  subjectType: 'order',
                  subjectId: response.body.id,
                  operationKey: `order-placed:${response.body.id}`,
                  correlationId: expect.any(String),
                  payload: {
                    customerId: '103',
                    orderProducts: [
                      { id: response.body.orderProducts[0].id, product: { id: '100' } },
                      { id: response.body.orderProducts[1].id, product: { id: '100' } },
                    ],
                  },
                  occurredAt: expect.any(String),
                },
              ],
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
          .send({ productIds: ['100'] });

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual({
          response: {
            status: HttpStatus.BAD_REQUEST,
            body: {
              code: 'IDEMPOTENCY_KEY_REQUIRED',
              details: null,
              message: 'The Idempotency-Key header is required for this operation',
              statusCode: HttpStatus.BAD_REQUEST,
            },
          },
          state: { database: { order: [] } },
        });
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
        }).toEqual({
          response: {
            status: HttpStatus.CONFLICT,
            body: {
              code: 'ORDER_STOCK_INSUFFICIENT',
              details: { productId: '106', requested: 1, available: 0 },
              message: 'Product 106 has 0 in stock, 1 requested',
              statusCode: HttpStatus.CONFLICT,
            },
          },
          state: { database: { order: [], idempotency_key: [] } },
        });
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
          .send({ productIds: [productId] });

        const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { order: orderData } },
        }).toEqual({
          response: {
            status: HttpStatus.UNPROCESSABLE_ENTITY,
            body: {
              code: 'ORDER_PRODUCT_NOT_FOUND',
              details: { productId },
              message: `Product ${productId} was not found`,
              statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
            },
          },
          state: { database: { order: [] } },
        });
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
        const sortedResponses = responses.toSorted((left, right) => left.status - right.status);

        const [{ quantity }] = await this.ctx.dataSource.query(
          'SELECT SUM(quantity) AS quantity FROM product_stock WHERE product_id = ?',
          ['103'],
        );

        expect({
          responses: sortedResponses.map(({ status, body }) => ({ status, body })),
          state: { database: { product_stock: { quantity: Number(quantity) } } },
        }).toEqual({
          responses: [
            {
              status: HttpStatus.CREATED,
              body: {
                id: expect.stringMatching(/^\d+$/),
                createdAt: expect.any(String),
                orderProducts: [
                  {
                    id: expect.stringMatching(/^\d+$/),
                    product: { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
                  },
                  {
                    id: expect.stringMatching(/^\d+$/),
                    product: { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
                  },
                ],
              },
            },
            {
              status: HttpStatus.CONFLICT,
              body: {
                code: 'ORDER_STOCK_INSUFFICIENT',
                details: { productId: '103', requested: 2, available: 1 },
                message: 'Product 103 has 1 in stock, 2 requested',
                statusCode: HttpStatus.CONFLICT,
              },
            },
          ],
          state: { database: { product_stock: { quantity: 1 } } },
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
            .send({ productIds: ['100'] });

          const orderData = await this.ctx.dataSource.query('SELECT id FROM `order` WHERE id > ?', [
            lastId,
          ]);
          const idempotencyKeyData = await this.ctx.dataSource.query(
            'SELECT scope, status, response_body FROM idempotency_key WHERE idempotency_key = ?',
            ['e2e-order-in-flight-key'],
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { order: orderData, idempotency_key: idempotencyKeyData } },
          }).toEqual({
            response: {
              status: HttpStatus.CONFLICT,
              body: {
                code: 'IDEMPOTENT_REQUEST_IN_FLIGHT',
                details: null,
                message:
                  'Idempotency-Key e2e-order-in-flight-key is still being processed, retry shortly',
                statusCode: HttpStatus.CONFLICT,
              },
            },
            state: {
              database: {
                order: [],
                idempotency_key: [
                  { scope: 'customer:101', status: 'in_flight', response_body: null },
                ],
              },
            },
          });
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
        }).toEqual({
          responses: {
            created: expect.arrayOf({
              status: HttpStatus.CREATED,
              body: createdResponses[0].body,
            }),
            refused: expect.arrayOf({
              status: HttpStatus.CONFLICT,
              body: {
                code: 'IDEMPOTENT_REQUEST_IN_FLIGHT',
                details: null,
                message:
                  'Idempotency-Key e2e-order-same-key-race is still being processed, retry shortly',
                statusCode: HttpStatus.CONFLICT,
              },
            }),
          },
          state: { database: { order: [{ id: createdResponses[0].body.id }] } },
        });
      });
    });
  }

  public getList(): void {
    describe('GET /api/orders', () => {
      it('should list only the orders of the caller, newest first, without their products', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.OK,
            body: {
              page: 1,
              limit: 20,
              count: 2,
              pageCount: 1,
              total: 2,
              data: [
                { id: '602', createdAt: '2026-01-02T00:00:00.000Z' },
                { id: '601', createdAt: '2026-01-01T00:00:00.000Z' },
              ],
            },
          },
        });
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/orders/:orderId', () => {
      it('should read an order of the caller with a line per unit', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/601')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.OK,
            body: {
              id: '601',
              createdAt: '2026-01-01T00:00:00.000Z',
              orderProducts: [
                {
                  id: '602',
                  product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
                },
              ],
            },
          },
        });
      });

      it.each([
        ['the order of another customer', '600'],
        ['an unknown order', '999'],
      ])('should answer %s with the same 404', async (_, orderId) => {
        const response = await request(this.ctx.app.getHttpServer())
          .get(`/api/orders/${orderId}`)
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.NOT_FOUND,
            body: {
              code: 'ORDER_NOT_FOUND',
              details: null,
              message: `Order ${orderId} was not found`,
              statusCode: HttpStatus.NOT_FOUND,
            },
          },
        });
      });

      it('should refuse an order id that is not a number with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/orders/latest')
          .auth(this.ctx.accessTokenBob, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.BAD_REQUEST,
            body: {
              code: 'VALIDATION_FAILED',
              details: {
                fields: [{ field: 'orderId', messages: ['orderId must be a positive integer'] }],
              },
              message: 'The request is not valid',
              statusCode: HttpStatus.BAD_REQUEST,
            },
          },
        });
      });
    });
  }
}
