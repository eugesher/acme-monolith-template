import { HttpStatus } from '@nestjs/common';

export class OrderE2EExpected {
  public static readonly PLACE_SUCCESS = {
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
        order: [
          { id: expect.stringMatching(/^\d+$/), customer_id: '101', created_at: expect.any(Date) },
        ],
        order_product: [
          {
            id: expect.stringMatching(/^\d+$/),
            order_id: expect.stringMatching(/^\d+$/),
            product_id: '100',
          },
          {
            id: expect.stringMatching(/^\d+$/),
            order_id: expect.stringMatching(/^\d+$/),
            product_id: '100',
          },
        ],
        product_stock: [
          {
            id: expect.stringMatching(/^\d+$/),
            product_id: '100',
            order_product_id: expect.stringMatching(/^\d+$/),
            quantity: -1,
            created_at: expect.any(Date),
          },
          {
            id: expect.stringMatching(/^\d+$/),
            product_id: '100',
            order_product_id: expect.stringMatching(/^\d+$/),
            quantity: -1,
            created_at: expect.any(Date),
          },
        ],
        idempotency_key: [
          {
            id: expect.stringMatching(/^\d+$/),
            scope: 'customer:101',
            idempotency_key: 'e2e-order-place-key',
            request_fingerprint: 'c642d18d849f7f3adf3a79fbb20511eaa1e54d7f5e710bd05857095d606dd502',
            status: 'completed',
            response_body: expect.any(String),
            created_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            action: 'OrderPlaced',
            actorType: 'customer',
            actorId: '101',
            subjectType: 'order',
            subjectId: expect.stringMatching(/^\d+$/),
            operationKey: expect.stringMatching(/^order-placed:\d+$/),
            correlationId: 'e2e00000-0000-4000-8000-000000000003',
            payload: {
              customerId: '101',
              orderProducts: [
                { id: expect.stringMatching(/^\d+$/), product: { id: '100' } },
                { id: expect.stringMatching(/^\d+$/), product: { id: '100' } },
              ],
            },
            occurredAt: expect.any(String),
          },
        ],
        productStockPostSubtract: [
          {
            correlationId: 'e2e00000-0000-4000-8000-000000000003',
            productIds: ['100'],
            actorType: 'customer',
            actorId: '101',
          },
        ],
      },
    },
  };
  public static readonly PLACE_REPLAY = {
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
        ],
      },
    },
    state: {
      database: { order: [{ id: expect.stringMatching(/^\d+$/), customer_id: '103' }] },
      queues: {
        ledgerAppend: [
          {
            action: 'OrderPlaced',
            actorType: 'customer',
            actorId: '103',
            subjectType: 'order',
            subjectId: expect.stringMatching(/^\d+$/),
            operationKey: expect.stringMatching(/^order-placed:\d+$/),
            correlationId: expect.any(String),
            payload: {
              customerId: '103',
              orderProducts: [{ id: expect.stringMatching(/^\d+$/), product: { id: '100' } }],
            },
            occurredAt: expect.any(String),
          },
        ],
      },
    },
  };
  public static readonly PLACE_KEY_REUSED = {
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
  };
  public static readonly PLACE_KEY_OF_ANOTHER_CUSTOMER = {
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
        order: [{ id: expect.stringMatching(/^\d+$/), customer_id: '103' }],
        idempotency_key: [
          { scope: 'customer:101', status: 'completed' },
          { scope: 'customer:103', status: 'completed' },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            action: 'OrderPlaced',
            actorType: 'customer',
            actorId: '103',
            subjectType: 'order',
            subjectId: expect.stringMatching(/^\d+$/),
            operationKey: expect.stringMatching(/^order-placed:\d+$/),
            correlationId: expect.any(String),
            payload: {
              customerId: '103',
              orderProducts: [
                { id: expect.stringMatching(/^\d+$/), product: { id: '100' } },
                { id: expect.stringMatching(/^\d+$/), product: { id: '100' } },
              ],
            },
            occurredAt: expect.any(String),
          },
        ],
      },
    },
  };
  public static readonly PLACE_KEY_MISSING = {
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
  };
  public static readonly PLACE_STOCK_INSUFFICIENT = {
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
  };
  public static readonly PLACE_DRAFT_PRODUCT = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'ORDER_PRODUCT_NOT_FOUND',
        details: { missingProductIds: ['101'] },
        message: 'Some of the products do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { database: { order: [] } },
  };
  public static readonly PLACE_ARCHIVED_PRODUCT = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'ORDER_PRODUCT_NOT_FOUND',
        details: { missingProductIds: ['105'] },
        message: 'Some of the products do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { database: { order: [] } },
  };
  public static readonly PLACE_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'ORDER_PRODUCT_NOT_FOUND',
        details: { missingProductIds: ['999'] },
        message: 'Some of the products do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { database: { order: [] } },
  };
  public static readonly PLACE_LAST_UNITS_RACE = {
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
  };
  public static readonly PLACE_KEY_IN_FLIGHT = {
    response: {
      status: HttpStatus.CONFLICT,
      retryAfter: '1',
      body: {
        code: 'IDEMPOTENT_REQUEST_IN_FLIGHT',
        details: null,
        message: 'Idempotency-Key e2e-order-in-flight-key is still being processed, retry shortly',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      database: {
        order: [],
        idempotency_key: [{ scope: 'customer:101', status: 'in_flight', response_body: null }],
      },
    },
  };
  public static readonly PLACE_SAME_KEY_RACE = {
    responses: {
      created: expect.arrayOf({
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
    state: { database: { order: [{ id: expect.stringMatching(/^\d+$/) }] } },
  };
  public static readonly GET_LIST_SUCCESS = {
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
  };
  public static readonly GET_DETAILS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '601',
        createdAt: '2026-01-01T00:00:00.000Z',
        orderProducts: [
          { id: '602', product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' } },
        ],
      },
    },
  };
  public static readonly GET_DETAILS_OF_ANOTHER_CUSTOMER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ORDER_NOT_FOUND',
        details: null,
        message: 'Order 600 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly GET_DETAILS_UNKNOWN_ORDER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ORDER_NOT_FOUND',
        details: null,
        message: 'Order 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly GET_DETAILS_MALFORMED_ID = {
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
  };
}
