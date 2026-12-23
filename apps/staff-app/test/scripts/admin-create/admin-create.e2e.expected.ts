import { HttpStatus } from '@nestjs/common';

export class AdminCreateE2EExpected {
  public static readonly RUN_SUCCESS = {
    result: { status: 0, stdout: 'Created admin first.admin@example.com\n', stderr: '' },
    state: {
      changed: ['table staff_user', 'table staff_user_roles'],
      responses: {
        login: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
        me: {
          status: HttpStatus.OK,
          body: {
            id: expect.stringMatching(/^\d+$/),
            email: 'first.admin@example.com',
            roles: [{ id: '1', name: 'admin' }],
          },
        },
        roles: { status: HttpStatus.OK },
      },
      database: {
        staff_user: [
          {
            id: expect.stringMatching(/^\d+$/),
            email: 'first.admin@example.com',
            password_hash: expect.stringMatching(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/),
            status: 'active',
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
          },
        ],
        staff_user_roles: [{ role_id: '1' }],
        staff_role: [{ id: '1', name: 'admin' }],
      },
    },
  };
  public static readonly RUN_EMAIL_TAKEN = {
    result: {
      status: 1,
      stdout: '',
      stderr: expect.stringMatching(/^Admin creation failed: Duplicate entry .+\n$/),
    },
    state: {
      changed: [],
      database: {
        staff_user: [{ id: expect.stringMatching(/^\d+$/), email: 'first.admin@example.com' }],
        staff_user_roles: [{ role_id: '1' }],
      },
    },
  };
  public static readonly RUN_ROLE_REUSED = {
    result: { status: 0, stdout: 'Created admin another.admin@example.com\n', stderr: '' },
    state: {
      changed: ['table staff_user', 'table staff_user_roles'],
      database: {
        staff_role: [{ id: '1', name: 'admin' }],
        staff_user_roles: [
          { email: 'another.admin@example.com', role_id: '1' },
          { email: 'first.admin@example.com', role_id: '1' },
        ],
      },
    },
  };
  public static readonly RUN_PASSWORD_TOO_SHORT = {
    result: {
      status: 1,
      stdout: '',
      stderr:
        'Admin creation failed: Config validation error: "ADMIN_PASSWORD" length must be at least 12 characters long\n',
    },
    state: { changed: [], database: { staff_user: [] } },
  };
  public static readonly RUN_ROLE_CREATED = {
    result: { status: 0, stdout: 'Created admin second.admin@example.com\n', stderr: '' },
    state: {
      changed: [
        'table staff_role',
        'table staff_role_permissions',
        'table staff_user',
        'table staff_user_roles',
      ],
      database: {
        staff_role: [{ id: expect.stringMatching(/^\d+$/), name: 'admin' }],
        staff_role_permissions: [{ code: 'access:manage' }],
        staff_user_roles: [{ name: 'admin' }],
      },
    },
  };
}
