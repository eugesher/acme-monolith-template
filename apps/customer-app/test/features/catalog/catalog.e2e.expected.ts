import { HttpStatus } from '@nestjs/common';

export class CatalogE2EExpected {
  private static readonly FIRST_PAGE = {
    page: 1,
    limit: 20,
    count: 3,
    pageCount: 1,
    total: 3,
    data: [
      { id: '106', sku: 'SKU-0007', name: 'Sold out product' },
      { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
      { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
    ],
  };
  public static readonly GET_PRODUCTS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: CatalogE2EExpected.FIRST_PAGE,
    },
    state: {
      changed: ['cache acme:catalog:v2:page:1:limit:20'],
      cache: { value: CatalogE2EExpected.FIRST_PAGE },
    },
  };
  public static readonly GET_PRODUCTS_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 2,
        limit: 1,
        count: 1,
        pageCount: 3,
        total: 3,
        data: [{ id: '103', sku: 'SKU-0004', name: 'Product to archive' }],
      },
    },
    state: {
      changed: ['cache acme:catalog:v2:page:2:limit:1'],
      cache: {
        value: {
          page: 2,
          limit: 1,
          count: 1,
          pageCount: 3,
          total: 3,
          data: [{ id: '103', sku: 'SKU-0004', name: 'Product to archive' }],
        },
      },
    },
  };
  public static readonly GET_PRODUCTS_CACHED = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 2,
        count: 2,
        pageCount: 2,
        total: 3,
        data: [
          { id: '106', sku: 'SKU-0007', name: 'Sold out product' },
          { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
        ],
      },
    },
    state: {
      changed: ['cache acme:catalog:v2:page:1:limit:2'],
      cache: {
        keys: ['acme:catalog:v2:page:1:limit:2'],
        value: {
          page: 1,
          limit: 2,
          count: 2,
          pageCount: 2,
          total: 3,
          data: [
            { id: '106', sku: 'SKU-0007', name: 'Sold out product' },
            { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
          ],
        },
        ttl: expect.any(Number),
      },
    },
  };
  public static readonly GET_PRODUCTS_FROM_CACHE = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [{ id: '999', sku: 'SKU-CACHED', name: 'Cached product' }],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_PRODUCTS_ZERO_LIMIT = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'limit', messages: ['limit must be a positive number'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_PRODUCTS_WITHOUT_CACHE = {
    ...CatalogE2EExpected.GET_PRODUCTS_SUCCESS,
    state: { changed: [], cache: { keys: [] } },
  };
  public static readonly GET_PRODUCTS_BROKEN_CACHE = {
    ...CatalogE2EExpected.GET_PRODUCTS_SUCCESS,
    state: { changed: [], cache: { value: '{"page": 1' } },
  };
  public static readonly GET_PRODUCTS_NULL_CACHE = {
    ...CatalogE2EExpected.GET_PRODUCTS_SUCCESS,
    state: {
      changed: ['cache acme:catalog:v2:page:1:limit:20'],
      cache: { value: JSON.stringify(CatalogE2EExpected.FIRST_PAGE) },
    },
  };
  public static readonly GET_PRODUCTS_SIMULTANEOUS = {
    responses: [
      { status: HttpStatus.OK, total: 3 },
      { status: HttpStatus.OK, total: 3 },
      { status: HttpStatus.OK, total: 3 },
    ],
    state: {
      changed: ['cache acme:catalog:v2:page:1:limit:20'],
      reads: 1,
      cache: { value: CatalogE2EExpected.FIRST_PAGE },
    },
  };
  public static readonly GET_PRODUCTS_PAST_THE_LAST_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: { page: 5, limit: 100, count: 0, pageCount: 1, total: 3, data: [] },
    },
    state: {
      changed: ['cache acme:catalog:v2:page:5:limit:100'],
      cache: { value: { page: 5, limit: 100, count: 0, pageCount: 1, total: 3, data: [] } },
    },
  };
  public static readonly GET_PRODUCTS_INVALID_QUERY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'page', messages: ['page must not be greater than 1000'] },
            {
              field: 'limit',
              messages: ['limit must be an integer number'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_PRODUCTS_TABLE_MISSING = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'INTERNAL_SERVER_ERROR',
        details: null,
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: { changed: [], cache: { keys: [] } },
  };
}
