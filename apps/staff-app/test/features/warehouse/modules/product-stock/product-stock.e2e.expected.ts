import { HttpStatus } from '@nestjs/common';

export class ProductStockE2EExpected {
  public static readonly GET_ONE_SUCCESS = {
    response: { status: HttpStatus.OK, body: { productId: '100', onHand: 8 } },
    state: { changed: [] },
  };
  public static readonly GET_ONE_WITHOUT_MOVEMENTS = {
    response: { status: HttpStatus.OK, body: { productId: '104', onHand: 0 } },
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly GET_ONE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'productId',
              messages: ['productId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly ADD_SUCCESS = {
    response: { status: HttpStatus.OK, body: { productId: '106', onHand: 5 } },
    state: {
      changed: ['queue ledger-append', 'table idempotency_key', 'table product_stock'],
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
    state: {
      changed: ['queue ledger-append', 'table idempotency_key', 'table product_stock'],
      database: {
        product_stock: [{ quantity: 5 }, { quantity: 3 }],
        idempotency_key: [{ scope: 'staff:1', status: 'completed' }],
      },
      queues: { ledgerAppend: ['product-restocked'] },
    },
  };
  public static readonly ADD_REPLAY = {
    arranged: {
      productStockResponse: { status: HttpStatus.OK, body: { productId: '100', onHand: 10 } },
    },
    response: { status: HttpStatus.OK, body: { productId: '100', onHand: 10 } },
    state: {
      changed: [],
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
        message: 'The Idempotency-Key was already used with a different request body',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { changed: [], database: { product_stock: [{ product_id: '102', quantity: 1 }] } },
  };
  public static readonly ADD_ARCHIVED_PRODUCT = {
    response: { status: HttpStatus.OK, body: { productId: '105', onHand: 9 } },
    state: {
      changed: ['queue ledger-append', 'table idempotency_key', 'table product_stock'],
      database: {
        product: [{ id: '105', status: 'archived', version: 2 }],
        product_stock: [{ quantity: 4 }, { quantity: 5 }],
        idempotency_key: [{ scope: 'staff:2', status: 'completed' }],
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
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly ADD_KEY_IN_FLIGHT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'IDEMPOTENCY_KEY_IN_FLIGHT',
        details: null,
        message: 'The request under this Idempotency-Key is still being processed, retry shortly',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: [],
      database: {
        product_stock: [],
        idempotency_key: [{ scope: 'staff:2', status: 'in_flight', response_body: null }],
      },
    },
  };
  public static readonly ADD_ZERO = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'quantity', messages: ['quantity must be a positive number'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: {
      changed: [],
      database: { product_stock: [], idempotency_key: [] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ADD_ABOVE_LIMIT = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'quantity', messages: ['quantity must not be greater than 100000'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: {
      changed: [],
      database: { product_stock: [], idempotency_key: [] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ADD_FRACTION = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'quantity', messages: ['quantity must be an integer number'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: {
      changed: [],
      database: { product_stock: [], idempotency_key: [] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ADD_KEY_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IDEMPOTENCY_KEY_INVALID',
        details: null,
        message: 'The Idempotency-Key header must be at most 128 characters',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly ADD_LARGEST = {
    response: { status: HttpStatus.OK, body: { productId: '192', onHand: 100000 } },
    state: {
      changed: ['queue ledger-append', 'table idempotency_key', 'table product_stock'],
      database: {
        product_stock: [{ quantity: 100000 }],
        idempotency_key: [
          {
            scope: 'staff:2',
            status: 'completed',
            response_body: '{"productId":"192","onHand":100000}',
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            action: 'product-restocked',
            subjectId: '192',
            payload: { sku: 'SKU-0192', quantity: 100000 },
          },
        ],
      },
    },
  };
  public static readonly ADD_TWIN = {
    response: { status: HttpStatus.OK, body: { productId: '192', onHand: 5 } },
    state: {
      changed: ['queue ledger-append', 'table idempotency_key', 'table product_stock'],
      ...{
        database: {
          product_stock: [{ quantity: 5 }],
          idempotency_key: [
            {
              scope: 'staff:2',
              status: 'completed',
              response_body: '{"productId":"192","onHand":5}',
            },
          ],
        },
        queues: {
          ledgerAppend: [
            {
              action: 'product-restocked',
              subjectId: '192',
              payload: { sku: 'SKU-0192', quantity: 5 },
            },
          ],
        },
      },
      responses: {
        twin: [{ status: HttpStatus.CONFLICT, code: 'IDEMPOTENCY_KEY_IN_FLIGHT', retryAfter: '1' }],
      },
    },
  };
  public static readonly ADD_KEY_VANISHED = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'IDEMPOTENCY_KEY_IN_FLIGHT',
        details: null,
        message: 'The request under this Idempotency-Key is still being processed, retry shortly',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table idempotency_key'],
      database: { product_stock: [], idempotency_key: [] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ADD_KEY_PURGED = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'INTERNAL_SERVER_ERROR',
        details: null,
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: {
      changed: [],
      database: { product_stock: [], idempotency_key: [] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ADD_FAILED_THEN_RETRIED = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'INTERNAL_SERVER_ERROR',
        details: null,
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: {
      changed: [],
      failed: {
        database: { product_stock: [], idempotency_key: [] },
        queues: { ledgerAppend: [] },
      },
      responses: { retry: { status: HttpStatus.OK, body: { productId: '192', onHand: 5 } } },
      retried: {
        database: {
          product_stock: [{ quantity: 5 }],
          idempotency_key: [
            {
              scope: 'staff:2',
              status: 'completed',
              response_body: '{"productId":"192","onHand":5}',
            },
          ],
        },
        queues: {
          ledgerAppend: [
            {
              action: 'product-restocked',
              subjectId: '192',
              payload: { sku: 'SKU-0192', quantity: 5 },
            },
          ],
        },
      },
    },
  };
  public static readonly ADD_WITHOUT_LEDGER_QUEUE = {
    response: { status: HttpStatus.OK, body: { productId: '192', onHand: 5 } },
    state: {
      changed: ['table idempotency_key', 'table product_stock'],
      database: {
        product_stock: [{ quantity: 5 }],
        idempotency_key: [
          {
            scope: 'staff:2',
            status: 'completed',
            response_body: '{"productId":"192","onHand":5}',
          },
        ],
      },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ADD_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'productId', messages: ['productId must be a positive integer'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
}
