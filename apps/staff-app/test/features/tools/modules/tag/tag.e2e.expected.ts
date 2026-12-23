import { HttpStatus } from '@nestjs/common';

export class TagE2EExpected {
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
          {
            id: '300',
            name: 'fragile',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '301',
            name: 'promo',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '302',
            name: 'vip',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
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
        limit: 2,
        count: 1,
        pageCount: 2,
        total: 3,
        data: [
          {
            id: '302',
            name: 'vip',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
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
        id: '301',
        name: 'promo',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_UNKNOWN_TAG = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'TAG_NOT_FOUND',
        details: null,
        message: 'Tag 999 was not found',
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
              field: 'tagId',
              messages: ['tagId must be a positive integer'],
            },
          ],
        },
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
        name: 'heavy',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table tag'],
      database: {
        tag: [
          {
            id: expect.stringMatching(/^\d+$/),
            name: 'heavy',
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly CREATE_NAME_TAKEN = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'TAG_NAME_TAKEN',
        details: null,
        message: 'A tag named Fragile already exists',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly UPDATE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '390',
        name: 'winter',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table tag'],
      database: {
        tag: [
          {
            id: '390',
            name: 'winter',
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly UPDATE_SAME_NAME = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '390',
        name: 'seasonal',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_EMPTY_BODY = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '390',
        name: 'seasonal',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      changed: [],
      database: {
        tag: [
          {
            id: '390',
            name: 'seasonal',
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
    },
  };
  public static readonly UPDATE_NAME_TAKEN = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'TAG_NAME_TAKEN',
        details: null,
        message: 'A tag named vip already exists',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_UNKNOWN_TAG = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'TAG_NOT_FOUND',
        details: null,
        message: 'Tag 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly DELETE_SUCCESS = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: { changed: ['table tag', 'table tag_subject'], database: { tag: [], tag_subject: [] } },
  };
  public static readonly DELETE_UNKNOWN_TAG = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'TAG_NOT_FOUND',
        details: null,
        message: 'Tag 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly DELETE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'tagId',
              messages: ['tagId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_NAME_OF_WIDE_CHARACTERS = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'TAG_NAME_INVALID',
        details: null,
        message: 'Tag.name must be a non-empty string of at most 64 characters',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { tag: [] } },
  };
  public static readonly UPDATE_NAME_OF_WIDE_CHARACTERS = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'TAG_NAME_INVALID',
        details: null,
        message: 'Tag.name must be a non-empty string of at most 64 characters',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { tag: [{ id: '390', name: 'seasonal' }] } },
  };
  public static readonly UPDATE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'tagId',
              messages: ['tagId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_OTHER_TYPE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'name',
              messages: [
                'name must be shorter than or equal to 64 characters',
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
  public static readonly UPDATE_EMPTY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'name',
              messages: ['name must be longer than or equal to 1 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'name',
              messages: ['name must be shorter than or equal to 64 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_CONCURRENT = {
    responses: [
      { status: HttpStatus.CREATED, code: undefined },
      { status: HttpStatus.CONFLICT, code: 'TAG_NAME_TAKEN' },
    ],
    state: { changed: ['table tag'], database: { tag: [{ name: 'raced' }] } },
  };
  public static readonly CREATE_OTHER_TYPE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'name',
              messages: [
                'name must be shorter than or equal to 64 characters',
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
              field: 'name',
              messages: ['name must be shorter than or equal to 64 characters'],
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
