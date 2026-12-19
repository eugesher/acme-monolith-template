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
    state: { database: { staff_user: [] } },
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
    state: { database: { staff_user: [{ email: 'race-viewer@example.com' }] } },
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
    state: { database: { staff_user: [{ id: '2', email: 'editor@example.com' }] } },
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
    state: { database: { staff_user_roles: [] } },
  };
  public static readonly REASSIGN_ROLES_CONCURRENT = {
    responses: Array.from({ length: 6 }, () => ({ status: HttpStatus.OK })),
    state: {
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
    state: { database: { staff_user_roles: [{ user_id: '1', role_id: '1' }] } },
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
  };
  public static readonly LAST_ADMINS_CONCURRENT = {
    responses: { ok: 1 },
    state: { database: { active_managers: [{ id: expect.stringMatching(/^[12]$/) }] } },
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
    state: { database: { staff_user: [{ id: '4', status: 'disabled' }] } },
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
    state: { database: { staff_user: [{ id: '1', status: 'active' }] } },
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
    state: { database: { staff_user: [{ id: '2', status: 'active' }] } },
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
  };
  public static readonly GET_ROLES_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: { data: [{ id: '1', name: 'admin' }] },
    },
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
    state: { database: { staff_user: [{ email: 'padded@example.com' }] } },
  };
}
