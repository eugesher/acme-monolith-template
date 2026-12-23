import { HttpStatus } from '@nestjs/common';

export class UserE2EExpected {
  public static readonly REGISTER_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        email: 'new-viewer@example.com',
        status: 'active',
        roleIds: ['3'],
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_user', 'table staff_user_roles'],
      responses: {
        login: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
      },
      database: {
        staff_user: [
          {
            id: expect.stringMatching(/^\d+$/),
            email: 'new-viewer@example.com',
            password_hash: expect.stringMatching(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/),
            status: 'active',
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
        ],
        staff_user_roles: [{ user_id: expect.stringMatching(/^\d+$/), role_id: '3' }],
      },
    },
  };
  public static readonly REGISTER_UNKNOWN_ROLE = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'USER_ROLE_NOT_FOUND',
        details: { missingRoleIds: ['99'] },
        message: 'Some of the roles do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { changed: [], database: { staff_user: [] } },
  };
  public static readonly REGISTER_RACE = {
    responses: [
      {
        status: HttpStatus.CREATED,
        body: {
          id: expect.stringMatching(/^\d+$/),
          email: 'race-viewer@example.com',
          status: 'active',
          roleIds: ['3'],
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        },
      },
      {
        status: HttpStatus.CONFLICT,
        body: {
          code: 'USER_EMAIL_TAKEN',
          details: null,
          message: 'Email is already registered',
          statusCode: HttpStatus.CONFLICT,
        },
      },
    ],
    state: {
      changed: ['table staff_user', 'table staff_user_roles'],
      database: {
        staff_user: [{ email: 'race-viewer@example.com' }],
        staff_user_roles: [{ role_id: '3' }],
      },
    },
  };
  public static readonly REGISTER_EMAIL_TAKEN = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'USER_EMAIL_TAKEN',
        details: null,
        message: 'Email is already registered',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { changed: [], database: { staff_user: [{ id: '2', email: 'editor@example.com' }] } },
  };
  public static readonly REGISTER_EMPTY_ROLES = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        email: 'no-role@example.com',
        status: 'active',
        roleIds: [],
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_user'],
      database: {
        staff_user: [{ id: expect.stringMatching(/^\d+$/), email: 'no-role@example.com' }],
        staff_user_roles: [],
      },
    },
  };
  public static readonly REASSIGN_ROLES_EMPTY = {
    response: {
      status: HttpStatus.OK,
      body: { data: [] },
    },
    state: { changed: ['table staff_user_roles'], database: { staff_user_roles: [] } },
  };
  public static readonly REASSIGN_ROLES_CONCURRENT = {
    responses: Array.from({ length: 6 }, () => ({ status: HttpStatus.OK })),
    state: {
      changed: ['table staff_user_roles'],
      database: {
        staff_user_roles: [{ user_id: '4', role_id: expect.stringMatching(/^[12]$/) }],
      },
    },
  };
  public static readonly REASSIGN_ROLES_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          { id: '2', name: 'editor' },
          { id: '3', name: 'viewer' },
        ],
      },
    },
    state: {
      changed: ['table staff_user_roles'],
      database: {
        staff_user_roles: [
          { user_id: '4', role_id: '2' },
          { user_id: '4', role_id: '3' },
        ],
      },
    },
  };
  public static readonly REASSIGN_ROLES_UNKNOWN_ROLE = {
    response: {
      status: HttpStatus.UNPROCESSABLE_ENTITY,
      body: {
        code: 'USER_ROLE_NOT_FOUND',
        details: { missingRoleIds: ['99'] },
        message: 'Some of the roles do not exist',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: {
      changed: [],
      database: {
        staff_user_roles: [
          { user_id: '4', role_id: '2' },
          { user_id: '4', role_id: '3' },
        ],
      },
    },
  };
  public static readonly REASSIGN_ROLES_OWN_ACCESS_LOST = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'USER_OWN_ACCESS_LOST',
        details: null,
        message: 'This change would leave you without access:manage',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { changed: [], database: { staff_user_roles: [{ user_id: '1', role_id: '1' }] } },
  };
  public static readonly REASSIGN_ROLES_OWN_ACCESS_KEPT = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          { id: '1', name: 'admin' },
          { id: '2', name: 'editor' },
        ],
      },
    },
    state: {
      changed: ['table staff_user_roles'],
      database: {
        staff_user_roles: [
          { user_id: '1', role_id: '1' },
          { user_id: '1', role_id: '2' },
        ],
      },
    },
  };
  public static readonly REASSIGN_ROLES_UNKNOWN_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'USER_NOT_FOUND',
        details: null,
        message: 'User 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_ROLES_LAST_ADMINS_CONCURRENT = {
    responses: { ok: 1 },
    state: {
      changed: ['table staff_user_roles'],
      database: { active_managers: [{ id: expect.stringMatching(/^[12]$/) }] },
    },
  };
  public static readonly DISABLE_LAST_ADMINS_CONCURRENT = {
    responses: { ok: 1 },
    state: {
      changed: ['table staff_user'],
      database: { active_managers: [{ id: expect.stringMatching(/^[12]$/) }] },
    },
  };
  public static readonly DISABLE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '3',
        email: 'viewer@example.com',
        status: 'disabled',
        roleIds: ['3'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_user'],
      responses: {
        meBefore: { status: HttpStatus.OK },
        meAfter: { status: HttpStatus.UNAUTHORIZED },
      },
      database: { staff_user: [{ id: '3', status: 'disabled' }] },
    },
  };
  public static readonly DISABLE_DISABLED = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '4',
        email: 'disabled@example.com',
        status: 'disabled',
        roleIds: ['2', '3'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: { changed: [], database: { staff_user: [{ id: '4', status: 'disabled' }] } },
  };
  public static readonly DISABLE_SELF = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'USER_SELF_DISABLE',
        details: null,
        message: 'You cannot disable yourself',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { changed: [], database: { staff_user: [{ id: '1', status: 'active' }] } },
  };
  public static readonly DISABLE_UNKNOWN_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'USER_NOT_FOUND',
        details: null,
        message: 'User 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly ENABLE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '3',
        email: 'viewer@example.com',
        status: 'active',
        roleIds: ['3'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_user'],
      responses: {
        meBefore: { status: HttpStatus.UNAUTHORIZED },
        meAfter: { status: HttpStatus.OK },
      },
      database: { staff_user: [{ id: '3', status: 'active' }] },
    },
  };
  public static readonly ENABLE_ACTIVE = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '2',
        email: 'editor@example.com',
        status: 'active',
        roleIds: ['2'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: { changed: [], database: { staff_user: [{ id: '2', status: 'active' }] } },
  };
  public static readonly ENABLE_UNKNOWN_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'USER_NOT_FOUND',
        details: null,
        message: 'User 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly ENABLE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'userId',
              messages: ['userId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 4,
        pageCount: 1,
        total: 4,
        data: [
          {
            id: '4',
            email: 'disabled@example.com',
            status: 'disabled',
            roleIds: ['3'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '3',
            email: 'viewer@example.com',
            status: 'active',
            roleIds: ['3'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '2',
            email: 'editor@example.com',
            status: 'active',
            roleIds: ['2'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '1',
            email: 'admin@example.com',
            status: 'active',
            roleIds: ['1'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_MANY_SECOND_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 2,
        limit: 3,
        count: 1,
        pageCount: 2,
        total: 4,
        data: [
          {
            id: '1',
            email: 'admin@example.com',
            status: 'active',
            roleIds: ['1'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '4',
        email: 'disabled@example.com',
        status: 'disabled',
        roleIds: ['3'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ONE_UNKNOWN_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'USER_NOT_FOUND',
        details: null,
        message: 'User 99 was not found',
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
              field: 'userId',
              messages: ['userId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ROLES_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: { data: [{ id: '1', name: 'admin' }] },
    },
    state: { changed: [] },
  };
  public static readonly GET_ROLES_UNKNOWN_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'USER_NOT_FOUND',
        details: null,
        message: 'User 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_ROLES_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'userId',
              messages: ['userId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REGISTER_PADDED_EMAIL = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        email: 'padded@example.com',
        status: 'active',
        roleIds: [],
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table staff_user'],
      database: { staff_user: [{ email: 'padded@example.com' }] },
    },
  };
  public static readonly GET_MANY_PAST_THE_LAST_PAGE = {
    response: { status: HttpStatus.OK, body: { count: 0, data: [] } },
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
  public static readonly REGISTER_QUOTED_EMAIL = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'USER_EMAIL_INVALID',
        details: null,
        message: 'User email must be a well-formed address',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { staff_user: [] } },
  };
  public static readonly REGISTER_SHORT_PASSWORD = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'password',
              messages: ['password must be longer than or equal to 12 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { staff_user: [] } },
  };
  public static readonly REGISTER_LONG_PASSWORD = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'password',
              messages: ['password must be shorter than or equal to 256 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { staff_user: [] } },
  };
  public static readonly REGISTER_OTHER_TYPES = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'email',
              messages: [
                'email must be shorter than or equal to 255 characters',
                'email must be an email',
              ],
            },
            {
              field: 'password',
              messages: [
                'password must be shorter than or equal to 256 characters',
                'password must be longer than or equal to 12 characters',
                'password must be a string',
              ],
            },
            {
              field: 'roleIds',
              messages: [
                'roleIds must contain no more than 20 elements',
                'roleIds must be an array',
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
  public static readonly REGISTER_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'email',
              messages: [
                'email must be shorter than or equal to 255 characters',
                'email must be an email',
              ],
            },
            {
              field: 'password',
              messages: ['password must be shorter than or equal to 256 characters'],
            },
            {
              field: 'roleIds',
              messages: ['roleIds must contain no more than 20 elements'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REGISTER_INVALID_ROLE_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'roleIds',
              messages: ['each value in roleIds must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_ROLES_UNCHANGED = {
    response: { status: HttpStatus.OK, body: { data: [{ id: '1', name: 'admin' }] } },
    state: { changed: [], database: { staff_user_roles: [{ user_id: '1', role_id: '1' }] } },
  };
  public static readonly REASSIGN_ROLES_DISABLED_MEANWHILE = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'USER_OWN_ACCESS_LOST',
        details: null,
        message: 'This change would leave you without access:manage',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table staff_user'],
      database: { staff_user_roles: [{ user_id: '3', role_id: '3' }] },
    },
  };
  public static readonly REASSIGN_ROLES_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'userId',
              messages: ['userId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_ROLES_NOT_A_LIST = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'roleIds',
              messages: [
                'roleIds must contain no more than 20 elements',
                'roleIds must be an array',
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
  public static readonly REASSIGN_ROLES_TOO_MANY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'roleIds',
              messages: ['roleIds must contain no more than 20 elements'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly REASSIGN_ROLES_INVALID_ROLE_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'roleIds',
              messages: ['each value in roleIds must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly DISABLE_DISABLED_MEANWHILE = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'USER_OWN_ACCESS_LOST',
        details: null,
        message: 'This change would leave you without access:manage',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table staff_user'],
      database: { staff_user: [{ id: '3', status: 'active' }] },
    },
  };
  public static readonly DISABLE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'userId',
              messages: ['userId must be a positive integer'],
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
