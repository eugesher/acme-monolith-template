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
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly GET_MANY_UNUSED_TAG = {
    response: {
      status: HttpStatus.OK,
      body: { page: 1, limit: 20, count: 0, pageCount: 0, total: 0, data: [] },
    },
    state: { changed: [] },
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
    state: { changed: [] },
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
    state: { changed: [] },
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
    state: { changed: [] },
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
      changed: [],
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
    state: { changed: [] },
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
      changed: ['queue ledger-append', 'table product'],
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
    state: { changed: [], database: { product: [] } },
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
    state: {
      changed: [],
      database: { product: [{ id: '100', name: 'Seeded reference product' }] },
    },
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
      changed: ['cache acme:catalog:v2:page:1:limit:20', 'table product'],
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
      changed: [],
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
    state: { changed: [] },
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
      changed: [],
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
    state: { changed: [] },
  };
  public static readonly UPDATE_CONCURRENT = {
    responses: [
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
      { status: HttpStatus.OK },
    ],
    state: { changed: ['table product'], database: { product: [{ id: '104', version: 6 }] } },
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
      changed: ['cache acme:catalog:v2:page:1:limit:20', 'queue ledger-append', 'table product'],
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
      changed: [],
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
      changed: ['cache acme:catalog:v2:page:1:limit:20', 'queue ledger-append', 'table product'],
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
      changed: [],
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
      changed: ['queue ledger-append', 'table product'],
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
      changed: [],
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
      changed: [],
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
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly GET_TAGS_EMPTY = {
    response: { status: HttpStatus.OK, body: { data: [] } },
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly GET_TAGS_INVALID_ID = {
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
      changed: ['table tag_subject'],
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
      changed: ['table tag_subject'],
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
      changed: [],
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
    state: { changed: [] },
  };
  public static readonly GET_MANY_SECOND_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: { page: 2, limit: 3, count: 3, pageCount: 3, total: 7, ids: ['103', '102', '101'] },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_INVALID_QUERY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'tagId', messages: ['tagId must be a positive integer'] },
            { field: 'page', messages: ['page must be a positive number'] },
            { field: 'limit', messages: ['limit must not be greater than 100'] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_MALFORMED_ID = {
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
  public static readonly CREATE_LOWER_CASE_SKU = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'sku',
              messages: [
                'sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { product: [] } },
  };
  public static readonly CREATE_NAME_OF_WIDE_CHARACTERS = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'PRODUCT_NAME_INVALID',
        details: null,
        message: 'Product.name must be a non-empty string of at most 255 characters',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { product: [] } },
  };
  public static readonly CREATE_CONCURRENT = {
    responses: [
      { status: HttpStatus.CREATED, code: undefined },
      { status: HttpStatus.CONFLICT, code: 'PRODUCT_SKU_TAKEN' },
    ],
    state: {
      changed: ['queue ledger-append', 'table product'],
      database: {
        product: [{ sku: 'E2E-0005', name: 'Raced sku', status: 'draft', version: 1 }],
      },
      queues: { ledgerAppend: [{ sku: 'E2E-0005', name: 'Raced sku' }] },
    },
  };
  public static readonly CREATE_WITHOUT_LEDGER_QUEUE = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        sku: 'E2E-0006',
        name: 'Product without a ledger record',
        status: 'draft',
        version: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table product'],
      database: {
        product: [
          { sku: 'E2E-0006', name: 'Product without a ledger record', status: 'draft', version: 1 },
        ],
      },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly CREATE_TABLE_MISSING = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'INTERNAL_SERVER_ERROR',
        details: null,
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: { changed: [], queues: { ledgerAppend: [] } },
  };
  public static readonly CREATE_OTHER_TYPES = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'sku',
              messages: [
                'sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
                'sku must be a string',
              ],
            },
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
    state: { changed: [] },
  };
  public static readonly CREATE_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'sku',
              messages: [
                'sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
              ],
            },
            {
              field: 'name',
              messages: ['name must be shorter than or equal to 255 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_EMPTY_IF_MATCH = {
    response: { status: HttpStatus.OK },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Renamed without a version', status: 'draft', version: 2 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly UPDATE_NAME_OF_WIDE_CHARACTERS = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'PRODUCT_NAME_INVALID',
        details: null,
        message: 'Product.name must be a non-empty string of at most 255 characters',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 1 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly UPDATE_AFTER_CONFLICTS = {
    response: { status: HttpStatus.OK, body: { name: 'Renamed on the fifth attempt', version: 6 } },
    state: {
      changed: ['table product'],
      database: {
        product: [{ name: 'Renamed on the fifth attempt', status: 'draft', version: 6 }],
      },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly UPDATE_CONFLICT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'VERSION_CONFLICT',
        details: { currentVersion: 6 },
        message: 'Product 191 write lost the optimistic race after 5 attempts',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 6 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly UPDATE_OUTRUN_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 2 },
        message: 'Product 191: the If-Match version does not match the current version 2',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 2 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly UPDATE_STORED_VERSION_INVALID = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'PRODUCT_VERSION_INVALID',
        details: null,
        message: 'Product.version must be a positive integer, got 0',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 0 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly UPDATE_WITHOUT_CACHE = {
    response: { status: HttpStatus.OK },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Renamed without the cache', status: 'draft', version: 2 }] },
      queues: { ledgerAppend: [] },
    },
    cache: { keys: ['acme:catalog:v2:page:1:limit:20'] },
  };
  public static readonly ARCHIVE_UNKNOWN_PRODUCT = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'PRODUCT_NOT_FOUND',
        details: null,
        message: 'Product 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly ARCHIVE_STALE_IF_MATCH_ACTIVE = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 3 },
        message: 'Product 191: the If-Match version does not match the current version 3',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'active', version: 3 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ARCHIVE_STALE_IF_MATCH_ARCHIVED = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 3 },
        message: 'Product 191: the If-Match version does not match the current version 3',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'archived', version: 3 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ARCHIVE_DRAFT = {
    response: { status: HttpStatus.OK },
    state: {
      changed: ['queue ledger-append', 'table product'],
      database: { product: [{ name: 'Product of one case', status: 'archived', version: 2 }] },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-archived:191:2',
            payload: { sku: 'SKU-0191', previousStatus: 'draft' },
          },
        ],
      },
    },
  };
  public static readonly ARCHIVE_CONCURRENT = {
    responses: [
      { status: HttpStatus.OK, version: 2 },
      { status: HttpStatus.OK, version: 2 },
      { status: HttpStatus.OK, version: 2 },
    ],
    state: {
      changed: ['queue ledger-append', 'table product'],
      database: { product: [{ name: 'Product of one case', status: 'archived', version: 2 }] },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-archived:191:2',
            payload: { sku: 'SKU-0191', previousStatus: 'active' },
          },
        ],
      },
    },
  };
  public static readonly ARCHIVE_WITHOUT_REDIS = {
    response: { status: HttpStatus.OK },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Product of one case', status: 'archived', version: 2 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly ARCHIVE_STORED_VERSION_ZERO = {
    response: { status: HttpStatus.OK, body: { version: 1 } },
    state: {
      changed: ['queue ledger-append', 'table product'],
      database: { product: [{ name: 'Product of one case', status: 'archived', version: 1 }] },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-archived:191:1',
            payload: { sku: 'SKU-0191', previousStatus: 'active' },
          },
        ],
      },
    },
  };
  public static readonly ARCHIVE_MALFORMED_IF_MATCH = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IF_MATCH_INVALID',
        details: null,
        message: 'The If-Match header must be a non-negative integer version',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly PUBLISH_STALE_IF_MATCH_DRAFT = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 3 },
        message: 'Product 191: the If-Match version does not match the current version 3',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 3 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_STALE_IF_MATCH_ACTIVE = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 3 },
        message: 'Product 191: the If-Match version does not match the current version 3',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'active', version: 3 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_NEGATIVE_STOCK = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'PRODUCT_OUT_OF_STOCK',
        details: null,
        message: 'Product 191 has no stock, restock it before publishing',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 1 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_CONCURRENT = {
    responses: [
      { status: HttpStatus.OK, version: 2 },
      { status: HttpStatus.OK, version: 2 },
      { status: HttpStatus.OK, version: 2 },
    ],
    state: {
      changed: ['queue ledger-append', 'table product'],
      database: { product: [{ name: 'Product of one case', status: 'active', version: 2 }] },
      queues: {
        ledgerAppend: [
          {
            operationKey: 'product-published:191:2',
            payload: { sku: 'SKU-0191', previousStatus: 'draft' },
          },
        ],
      },
    },
  };
  public static readonly PUBLISH_CONFLICT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'VERSION_CONFLICT',
        details: { currentVersion: 6 },
        message: 'Product 191 write lost the optimistic race after 5 attempts',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 6 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_OUTRUN_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 2 },
        message: 'Product 191: the If-Match version does not match the current version 2',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: ['table product'],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 2 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_STORED_VERSION_INVALID = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'PRODUCT_VERSION_INVALID',
        details: null,
        message: 'Product.version must be a positive integer, got 0',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: {
      changed: [],
      database: { product: [{ name: 'Product of one case', status: 'draft', version: 0 }] },
      queues: { ledgerAppend: [] },
    },
  };
  public static readonly PUBLISH_INVALID_ID = {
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
  public static readonly PUBLISH_MALFORMED_IF_MATCH = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IF_MATCH_INVALID',
        details: null,
        message: 'The If-Match header must be a non-negative integer version',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REPLACE_TAGS_UNCHANGED = {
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
      changed: [],
      database: {
        tag_subject: [
          { tag_id: '300', created_at: new Date('2026-01-01T00:00:00.000Z') },
          { tag_id: '301', created_at: new Date('2026-01-01T00:00:00.000Z') },
        ],
      },
    },
  };
  public static readonly REPLACE_TAGS_MALFORMED_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'tagIds', messages: ['each value in tagIds must be a positive integer'] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { tag_subject: [] } },
  };
  public static readonly REPLACE_TAGS_INVALID_ID = {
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
  public static readonly REPLACE_TAGS_NOT_A_LIST = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'tagIds',
              messages: ['tagIds must contain no more than 20 elements', 'tagIds must be an array'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REPLACE_TAGS_TOO_MANY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'tagIds',
              messages: ['tagIds must contain no more than 20 elements'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
}
