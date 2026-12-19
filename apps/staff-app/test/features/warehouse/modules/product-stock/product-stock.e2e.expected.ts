import { HttpStatus } from '@nestjs/common';

export class ProductStockE2EExpected {
  public static readonly GET_ONE_SUCCESS = {
    response: { status: HttpStatus.OK, body: { productId: '100', onHand: 8 } },
  };
  public static readonly GET_ONE_WITHOUT_MOVEMENTS = {
    response: { status: HttpStatus.OK, body: { productId: '104', onHand: 0 } },
  };
  public static readonly GET_ONE_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly ADD_SUCCESS = {
    response: { status: HttpStatus.OK, body: { productId: '106', onHand: 5 } },
    state: {
      database: {
        product_stock: [
          {
            id: '701',
            product_id: '106',
            quantity: 1,
            order_product_id: null,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
          },
          {
            id: '703',
            product_id: '106',
            quantity: -1,
            order_product_id: '601',
            created_at: new Date('2026-01-01T00:00:00.000Z'),
          },
          {
            id: expect.stringMatching(/^\d+$/),
            product_id: '106',
            quantity: 5,
            order_product_id: null,
            created_at: expect.any(Date),
          },
        ],
        idempotency_key: [
          {
            id: expect.stringMatching(/^\d+$/),
            scope: 'staff:2',
            idempotency_key: 'e2e-restock-key',
            request_fingerprint: 'f221eaac047dc3cc80d8c9ee9d9c752481cb15973ff880c71519f4158a3ec24e',
            status: 'completed',
            response_body: expect.any(String),
            created_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            operationKey: expect.stringMatching(/^product-restocked:\d+$/),
            subjectType: 'product',
            subjectId: '106',
            action: 'product-restocked',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0007', quantity: 5 },
            occurredAt: expect.any(String),
            correlationId: 'e2e00000-0000-4000-8000-000000000013',
          },
        ],
      },
      cache: { keys: ['acme:catalog:v2:page:1:limit:20'] },
    },
  };
  public static readonly ADD_DRAFT = {
    response: { status: HttpStatus.OK, body: { productId: '101', onHand: 8 } },
  };
  public static readonly ADD_REPLAY = {
    arranged: {
      productStockResponse: { status: HttpStatus.OK, body: { productId: '100', onHand: 10 } },
    },
    response: { status: HttpStatus.OK, body: { productId: '100', onHand: 10 } },
    state: {
      database: {
        product_stock: [
          { product_id: '100', quantity: 10, order_product_id: null },
          { product_id: '100', quantity: -1, order_product_id: '600' },
          { product_id: '100', quantity: -1, order_product_id: '602' },
          { product_id: '100', quantity: 2, order_product_id: null },
        ],
      },
    },
  };
  public static readonly ADD_KEY_REUSED = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'IDEMPOTENCY_KEY_REUSED',
        details: null,
        message:
          'Idempotency-Key e2e-restock-reuse-key was already used with a different request body',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { database: { product_stock: [{ product_id: '102', quantity: 1 }] } },
  };
  public static readonly ADD_ARCHIVED_PRODUCT = {
    response: { status: HttpStatus.OK, body: { productId: '105', onHand: 9 } },
    state: {
      database: {
        product: [{ id: '105', status: 'archived', version: 2 }],
        product_stock: [{ quantity: 4 }, { quantity: 5 }],
      },
      queues: { ledgerAppend: ['product-restocked'] },
    },
  };
  public static readonly ADD_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly ADD_KEY_MISSING = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IDEMPOTENCY_KEY_REQUIRED',
        details: null,
        message: 'The Idempotency-Key header is required for this operation',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
  };
  public static readonly ADD_KEY_IN_FLIGHT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'IDEMPOTENCY_KEY_IN_FLIGHT',
        details: null,
        message:
          'Idempotency-Key e2e-restock-in-flight-key is still being processed, retry shortly',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      database: {
        product_stock: [],
        idempotency_key: [{ scope: 'staff:2', status: 'in_flight', response_body: null }],
      },
    },
  };
}
