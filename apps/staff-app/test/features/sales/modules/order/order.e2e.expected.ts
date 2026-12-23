import { HttpStatus } from '@nestjs/common';

export class OrderE2EExpected {
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 3,
        pageCount: 1,
        total: 3,
        data: [
          { id: '602', customerId: '102', createdAt: '2026-01-02T00:00:00.000Z' },
          { id: '601', customerId: '102', createdAt: '2026-01-01T00:00:00.000Z' },
          { id: '600', customerId: '101', createdAt: '2026-01-01T00:00:00.000Z' },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 2,
        limit: 1,
        count: 1,
        pageCount: 3,
        total: 3,
        data: [{ id: '601', customerId: '102', createdAt: '2026-01-01T00:00:00.000Z' }],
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
        count: 1,
        pageCount: 1,
        total: 1,
        data: [{ id: '600', customerId: '101', createdAt: '2026-01-01T00:00:00.000Z' }],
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
  public static readonly GET_MANY_INVALID_QUERY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'tagId', messages: ['tagId must be a positive integer'] },
            { field: 'page', messages: ['page must be a positive number'] },
            {
              field: 'limit',
              messages: ['limit must not be greater than 100'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '600',
        customerId: '101',
        createdAt: '2026-01-01T00:00:00.000Z',
        orderProducts: [
          { id: '600', product: { id: '100', sku: 'SKU-0001', name: 'Seeded reference product' } },
          { id: '601', product: { id: '106', sku: 'SKU-0007', name: 'Sold out product' } },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_UNKNOWN_ORDER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ORDER_NOT_FOUND',
        details: null,
        message: 'Order 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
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
          fields: [{ field: 'orderId', messages: ['orderId must be a positive integer'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_TAGS_SUCCESS = {
    response: { status: HttpStatus.OK, body: { data: [{ id: '302', name: 'vip' }] } },
    state: { changed: [] },
  };
  public static readonly GET_TAGS_EMPTY = {
    response: { status: HttpStatus.OK, body: { data: [] } },
    state: { changed: [] },
  };
  public static readonly GET_TAGS_UNKNOWN_ORDER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ORDER_NOT_FOUND',
        details: null,
        message: 'Order 999 was not found',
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
              field: 'orderId',
              messages: ['orderId must be a positive integer'],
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
          { id: '302', name: 'vip' },
        ],
      },
    },
    state: {
      changed: ['table tag_subject'],
      database: {
        tag_subject: [
          { tag_id: '300', subject_type: 'order', subject_id: '601' },
          { tag_id: '302', subject_type: 'order', subject_id: '601' },
        ],
      },
    },
  };
  public static readonly REPLACE_TAGS_REPLACE_AND_CLEAR = {
    response: { status: HttpStatus.OK, body: { data: [{ id: '300', name: 'fragile' }] } },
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
        code: 'ORDER_TAG_NOT_FOUND',
        details: { missingTagIds: ['998', '999'] },
        message: 'Some of the tags do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: {
      changed: [],
      responses: { tags: { status: HttpStatus.OK, body: { data: [{ id: '302', name: 'vip' }] } } },
    },
  };
  public static readonly REPLACE_TAGS_UNKNOWN_ORDER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'ORDER_NOT_FOUND',
        details: null,
        message: 'Order 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly REPLACE_TAGS_UNCHANGED = {
    arranged: { response: { status: HttpStatus.OK } },
    response: { status: HttpStatus.OK, body: { data: [{ id: '302', name: 'vip' }] } },
    state: { changed: [] },
  };
  public static readonly REPLACE_TAGS_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'orderId',
              messages: ['orderId must be a positive integer'],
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
  public static readonly REPLACE_TAGS_INVALID_TAG_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'tagIds',
              messages: ['each value in tagIds must be a positive integer'],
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
