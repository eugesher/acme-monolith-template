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
    state: { cache: { value: CatalogE2EExpected.FIRST_PAGE } },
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
  };
  public static readonly GET_PRODUCTS_WITHOUT_CACHE = {
    ...CatalogE2EExpected.GET_PRODUCTS_SUCCESS,
    state: { cache: { keys: [] } },
  };
}
