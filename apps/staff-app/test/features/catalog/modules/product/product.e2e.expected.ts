import { BadRequestException, HttpStatus } from '@nestjs/common';

export class ProductE2EExpected {
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 7,
        pageCount: 1,
        total: 7,
        data: [
          {
            id: '106',
            sku: 'SKU-0007',
            name: 'Sold out product',
            status: 'active',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '105',
            sku: 'SKU-0006',
            name: 'Archived product',
            status: 'archived',
            version: 2,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '104',
            sku: 'SKU-0005',
            name: 'Product under concurrent renames',
            status: 'draft',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '103',
            sku: 'SKU-0004',
            name: 'Product to archive',
            status: 'active',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '102',
            sku: 'SKU-0003',
            name: 'Product to rename',
            status: 'draft',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '101',
            sku: 'SKU-0002',
            name: 'Seeded draft product',
            status: 'draft',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '100',
            sku: 'SKU-0001',
            name: 'Seeded reference product',
            status: 'active',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  };
  public static readonly GET_MANY_BY_TAG = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 2,
        pageCount: 1,
        total: 2,
        data: [
          {
            id: '101',
            sku: 'SKU-0002',
            name: 'Seeded draft product',
            status: 'draft',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '100',
            sku: 'SKU-0001',
            name: 'Seeded reference product',
            status: 'active',
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  };
  public static readonly GET_MANY_UNUSED_TAG = {
    response: {
      status: HttpStatus.OK,
      body: { page: 1, limit: 20, count: 0, pageCount: 0, total: 0, data: [] },
    },
  };
  public static readonly GET_ONE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '102',
        sku: 'SKU-0003',
        name: 'Product to rename',
        status: 'draft',
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
  };
  public static readonly GET_ONE_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly GET_ONE_UNKNOWN_QUERY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'expand', messages: ['property expand should not exist'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
  };
  public static readonly CREATE_INVALID_JSON = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: {
      rootLoggerWarnCalls: [
        [
          {
            context: 'HttpExceptionFilter',
            err: expect.any(BadRequestException),
            method: 'POST',
            request: undefined,
            response: {
              code: 'VALIDATION_FAILED',
              details: { fields: [] },
              message: 'The request is not valid',
              statusCode: HttpStatus.BAD_REQUEST,
            },
            status: HttpStatus.BAD_REQUEST,
            url: '/api/catalog/products',
          },
          'Response with error',
        ],
      ],
    },
  };
  public static readonly ARCHIVE_UNKNOWN_BODY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'reason', messages: ['property reason should not exist'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
  };
  public static readonly CREATE_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        sku: 'E2E-0001',
        name: 'Created product',
        status: 'draft',
        version: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      database: {
        product: [
          {
            id: expect.stringMatching(/^\d+$/),
            sku: 'E2E-0001',
            name: 'Created product',
            status: 'draft',
            version: 1,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            operationKey: expect.stringMatching(/^product-created:\d+$/),
            subjectType: 'product',
            subjectId: expect.stringMatching(/^\d+$/),
            action: 'product-created',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'E2E-0001', name: 'Created product' },
            occurredAt: expect.any(String),
            correlationId: 'e2e00000-0000-4000-8000-000000000014',
          },
        ],
      },
    },
  };
  public static readonly CREATE_BLANK_NAME = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'name', messages: ['name must be longer than or equal to 1 characters'] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { database: { product: [] } },
  };
  public static readonly CREATE_SKU_TAKEN = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'PRODUCT_SKU_TAKEN',
        details: null,
        message: 'Product sku SKU-0001 is already registered',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { database: { product: [{ id: '100', name: 'Seeded reference product' }] } },
  };
  public static readonly UPDATE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '102',
        sku: 'SKU-0003',
        name: 'Renamed product',
        status: 'draft',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      database: {
        product: [
          {
            id: '102',
            sku: 'SKU-0003',
            name: 'Renamed product',
            status: 'draft',
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
      cache: { keys: [] },
    },
  };
  public static readonly UPDATE_EMPTY_BODY = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '101',
        sku: 'SKU-0002',
        name: 'Seeded draft product',
        status: 'draft',
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      database: {
        product: [
          {
            id: '101',
            sku: 'SKU-0002',
            name: 'Seeded draft product',
            status: 'draft',
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
    },
  };
  public static readonly UPDATE_NULL_NAME = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'name',
              messages: [
                'name must be shorter than or equal to 255 characters',
                'name must be longer than or equal to 1 characters',
                'name must be a string',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
  };
  public static readonly UPDATE_STALE_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 1 },
        message: 'Product 101: the If-Match version does not match the current version 1',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      database: {
        product: [
          {
            id: '101',
            sku: 'SKU-0002',
            name: 'Seeded draft product',
            status: 'draft',
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
    },
  };
  public static readonly UPDATE_MALFORMED_IF_MATCH = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IF_MATCH_INVALID',
        details: null,
        message: 'The If-Match header must be a non-negative integer version',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
  };
  public static readonly UPDATE_CONCURRENT = {
    responses: [
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
    ],
    state: { database: { product: [{ id: '104', version: 6 }] } },
  };
  public static readonly ARCHIVE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '103',
        sku: 'SKU-0004',
        name: 'Product to archive',
        status: 'archived',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      database: {
        product: [
          {
            id: '103',
            sku: 'SKU-0004',
            name: 'Product to archive',
            status: 'archived',
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-archived:103:2',
            subjectType: 'product',
            subjectId: '103',
            action: 'product-archived',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            occurredAt: expect.any(String),
            correlationId: 'e2e00000-0000-4000-8000-000000000015',
          },
        ],
      },
      cache: { keys: [] },
    },
  };
  public static readonly ARCHIVE_ARCHIVED_PRODUCT = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '105',
        sku: 'SKU-0006',
        name: 'Archived product',
        status: 'archived',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      database: {
        product: [
          {
            id: '105',
            sku: 'SKU-0006',
            name: 'Archived product',
            status: 'archived',
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '101',
        sku: 'SKU-0002',
        name: 'Seeded draft product',
        status: 'active',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      database: {
        product: [
          {
            id: '101',
            sku: 'SKU-0002',
            name: 'Seeded draft product',
            status: 'active',
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-published:101:2',
            subjectType: 'product',
            subjectId: '101',
            action: 'product-published',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0002', previousStatus: 'draft' },
            occurredAt: expect.any(String),
            correlationId: 'e2e00000-0000-4000-8000-000000000016',
          },
        ],
      },
      cache: { keys: [] },
    },
  };
  public static readonly PUBLISH_PUBLISHED_PRODUCT = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '100',
        sku: 'SKU-0001',
        name: 'Seeded reference product',
        status: 'active',
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      database: {
        product: [
          {
            id: '100',
            sku: 'SKU-0001',
            name: 'Seeded reference product',
            status: 'active',
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_ARCHIVED_PRODUCT = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '105',
        sku: 'SKU-0006',
        name: 'Archived product',
        status: 'active',
        version: 3,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      database: {
        product: [
          {
            id: '105',
            sku: 'SKU-0006',
            name: 'Archived product',
            status: 'active',
            version: 3,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-published:105:3',
            subjectType: 'product',
            subjectId: '105',
            action: 'product-published',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0006', previousStatus: 'archived' },
            occurredAt: expect.any(String),
            correlationId: 'e2e00000-0000-4000-8000-000000000017',
          },
        ],
      },
    },
  };
  public static readonly PUBLISH_OUT_OF_STOCK_DRAFT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'PRODUCT_OUT_OF_STOCK',
        details: null,
        message: 'Product 190 has no stock, restock it before publishing',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      database: { product: [{ status: 'draft', version: 1 }] },
      queues: { ledgerAppend: [] },
      cache: { keys: ['acme:catalog:v2:page:1:limit:20'] },
      responses: {
        restocked: {
          status: HttpStatus.OK,
          body: expect.objectContaining({ id: '190', status: 'active', version: 2 }),
        },
      },
    },
  };
  public static readonly PUBLISH_OUT_OF_STOCK_ARCHIVED = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'PRODUCT_OUT_OF_STOCK',
        details: null,
        message: 'Product 190 has no stock, restock it before publishing',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      database: { product: [{ status: 'archived', version: 1 }] },
      queues: { ledgerAppend: [] },
      cache: { keys: ['acme:catalog:v2:page:1:limit:20'] },
      responses: {
        restocked: {
          status: HttpStatus.OK,
          body: expect.objectContaining({ id: '190', status: 'active', version: 2 }),
        },
      },
    },
  };
  public static readonly PUBLISH_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly GET_TAGS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          { id: '300', name: 'fragile' },
          { id: '301', name: 'promo' },
        ],
      },
    },
  };
  public static readonly GET_TAGS_EMPTY = {
    response: { status: HttpStatus.OK, body: { data: [] } },
  };
  public static readonly GET_TAGS_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
  public static readonly REPLACE_TAGS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          { id: '300', name: 'fragile' },
          { id: '301', name: 'promo' },
        ],
      },
    },
    state: {
      database: {
        tag_subject: [
          { tag_id: '300', subject_type: 'product', subject_id: '103' },
          { tag_id: '301', subject_type: 'product', subject_id: '103' },
        ],
      },
    },
  };
  public static readonly REPLACE_TAGS_REPLACE_AND_CLEAR = {
    response: { status: HttpStatus.OK, body: { data: [{ id: '301', name: 'promo' }] } },
    state: {
      responses: { cleared: { status: HttpStatus.OK, body: { data: [] } } },
      database: { tag_subject: [] },
    },
  };
  public static readonly REPLACE_TAGS_UNKNOWN_TAG = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'PRODUCT_TAG_NOT_FOUND',
        details: { missingTagIds: ['998', '999'] },
        message: 'Some of the tags do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: {
      responses: {
        tags: {
          status: HttpStatus.OK,
          body: {
            data: [
              { id: '300', name: 'fragile' },
              { id: '301', name: 'promo' },
            ],
          },
        },
      },
    },
  };
  public static readonly REPLACE_TAGS_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
}
