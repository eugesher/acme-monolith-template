import { HttpStatus } from '@nestjs/common';

export class CatalogE2EExpected {
  public static readonly GET_PRODUCT_LIST_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 3,
        pageCount: 1,
        total: 3,
        data: [
          { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
          { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
          { id: '106', sku: 'SKU-0007', name: 'Sold out product' },
        ],
      },
    },
  };
  public static readonly GET_PRODUCT_LIST_PAGE = {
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
  };
  public static readonly GET_PRODUCT_LIST_CACHED = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 2,
        count: 2,
        pageCount: 2,
        total: 3,
        data: [
          { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
          { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
        ],
      },
    },
    state: {
      cache: {
        keys: ['acme:catalog:v1:page:1:limit:2'],
        value: {
          page: 1,
          limit: 2,
          count: 2,
          pageCount: 2,
          total: 3,
          data: [
            { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' },
            { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
          ],
        },
        ttl: expect.any(Number),
      },
    },
  };
  public static readonly GET_PRODUCT_LIST_FROM_CACHE = {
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
  };
  public static readonly GET_PRODUCT_LIST_ZERO_LIMIT = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'limit', messages: ['limit must be a positive number'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
  };
}
