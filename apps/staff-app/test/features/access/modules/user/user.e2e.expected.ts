import { HttpStatus } from '@nestjs/common';

export class UserE2EExpected {
  public static readonly REGISTER_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: { id: expect.stringMatching(/^\d+$/), email: 'new-viewer@example.com' },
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
        code: 'AUTH_ROLE_NOT_FOUND',
        details: null,
        message: 'Role 99 was not found',
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      },
    },
    state: { database: { staff_user: [] } },
  };
  public static readonly REGISTER_RACE = {
    responses: [
      {
        status: HttpStatus.CREATED,
        body: { id: expect.stringMatching(/^\d+$/), email: 'race-viewer@example.com' },
      },
      {
        status: HttpStatus.CONFLICT,
        body: {
          code: 'AUTH_EMAIL_TAKEN',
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
        code: 'AUTH_EMAIL_TAKEN',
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
      body: { id: expect.stringMatching(/^\d+$/), email: 'no-role@example.com' },
    },
    state: {
      database: {
        staff_user: [{ id: expect.stringMatching(/^\d+$/), email: 'no-role@example.com' }],
        staff_user_roles: [],
      },
    },
  };
  public static readonly REASSIGN_ROLES_EMPTY = {
    response: { status: HttpStatus.OK, body: { id: '4', roleIds: [] } },
    state: { database: { staff_user_roles: [] } },
  };
  public static readonly REASSIGN_ROLES_SUCCESS = {
    response: { status: HttpStatus.OK, body: { id: '4', roleIds: ['2', '3'] } },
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
        code: 'AUTH_ROLE_NOT_FOUND',
        details: null,
        message: 'Role 99 was not found',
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
  public static readonly REASSIGN_ROLES_LAST_ACCESS_MANAGER = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'AUTH_ACCESS_MANAGER_REQUIRED',
        details: null,
        message: 'At least one active user must keep access:manage',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { database: { staff_user_roles: [{ user_id: '1', role_id: '1' }] } },
  };
  public static readonly REASSIGN_ROLES_UNKNOWN_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'AUTH_USER_NOT_FOUND',
        details: null,
        message: 'User 99 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
  };
}
