import { HttpStatus } from '@nestjs/common';

export class LedgerE2EExpected {
  public static readonly GET_MANY_BY_SUBJECT = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: '400',
            operationKey: 'product-created:100',
            subjectType: 'product',
            subjectId: '100',
            action: 'product-created',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0001', name: 'Seeded reference product' },
            correlationId: '5eed0000-0000-4000-8000-000000000001',
            occurredAt: '2026-01-01T00:00:00.000Z',
            recordedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_MALFORMED_PAGE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'page',
              messages: [
                'page must not be greater than 1000',
                'page must be a positive number',
                'page must be an integer number',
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
  public static readonly GET_MANY_LIMIT_ABOVE_CAP = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'limit', messages: ['limit must not be greater than 100'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_UNKNOWN_SUBJECT_TYPE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectType',
              messages: [
                'subjectType must be one of the following values: customer, order, product',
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
  public static readonly GET_MANY_MALFORMED_CORRELATION_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'correlationId',
              messages: ['correlationId must be a UUID'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_BY_CORRELATION_ID = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: '490',
            operationKey: 'e2e-ledger:1',
            subjectType: 'product',
            subjectId: '101',
            action: 'product-created',
            actorType: null,
            actorId: null,
            payload: {},
            correlationId: 'e2e00000-0000-4000-8000-000000000026',
            occurredAt: '2026-01-07T08:00:00.000Z',
            recordedAt: '2026-01-07T08:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_SECOND_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: { page: 2, limit: 1, count: 1, pageCount: 2, total: 2, ids: ['400'] },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_EMPTY = {
    response: {
      status: HttpStatus.OK,
      body: { page: 1, limit: 20, count: 0, pageCount: 0, total: 0, data: [] },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_SUBJECT_ID_ALONE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'subjectId', messages: ['subjectId must come with subjectType'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_LONG_SUBJECT_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectId',
              messages: ['subjectId must be shorter than or equal to 64 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_EMPTY_SUBJECT_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectId',
              messages: ['subjectId must be longer than or equal to 1 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_LIST_OF_SUBJECT_IDS = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectId',
              messages: [
                'subjectId must be shorter than or equal to 64 characters',
                'subjectId must be longer than or equal to 1 characters',
                'subjectId must be a string',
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
}
