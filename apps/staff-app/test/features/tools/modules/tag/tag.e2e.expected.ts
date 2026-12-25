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
  };
  public static readonly UPDATE_IN_THE_SECOND_OF_THE_CREATION = {
    response: { status: HttpStatus.OK },
    state: { database: { tag: [{ updated: 'after the creation' }] } },
  };
  public static readonly DELETE_RACE = {
    responses: [
      { status: HttpStatus.NO_CONTENT, body: {} },
      {
        status: HttpStatus.NOT_FOUND,
        body: {
          code: 'TAG_NOT_FOUND',
          details: null,
          message: 'Tag 392 was not found',
          statusCode: HttpStatus.NOT_FOUND,
        },
      },
    ],
    state: { database: { tag: [] } },
  };
  public static readonly DELETE_SUCCESS = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: { database: { tag: [], tag_subject: [] } },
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
  };
}
