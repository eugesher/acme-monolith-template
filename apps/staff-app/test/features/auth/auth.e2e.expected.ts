import { HttpStatus } from '@nestjs/common';

export class AuthE2EExpected {
  public static readonly LOGIN_SUCCESS = {
    response: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
    state: {
      changed: [],
      responses: {
        me: {
          status: HttpStatus.OK,
          body: { id: '2', email: 'editor@example.com', roles: [{ id: '2', name: 'editor' }] },
        },
      },
      jwtPayload: { sub: '2', iat: expect.any(Number), exp: expect.any(Number), aud: 'staff' },
    },
  };
  public static readonly LOGIN_INVALID_CREDENTIALS = {
    response: {
      status: HttpStatus.UNAUTHORIZED,
      body: {
        code: 'AUTH_INVALID_CREDENTIALS',
        details: null,
        message: 'Invalid credentials',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
    },
    state: { changed: [] },
  };
  public static readonly LOGIN_USER_DISABLED = {
    response: {
      status: HttpStatus.FORBIDDEN,
      body: {
        code: 'AUTH_USER_DISABLED',
        details: null,
        message: 'User 4 is disabled',
        statusCode: HttpStatus.FORBIDDEN,
      },
    },
    state: { changed: [] },
  };
  public static readonly LOGIN_EMPTY_BODY = {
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
                'password must be longer than or equal to 1 characters',
                'password must be a string',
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
  public static readonly LOGIN_THROTTLED = {
    response: {
      status: HttpStatus.TOO_MANY_REQUESTS,
      body: {
        code: 'TOO_MANY_REQUESTS',
        details: null,
        message: 'Too many requests',
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
      },
      retryAfter: expect.stringMatching(/^[1-9]\d*$/),
    },
    state: {
      changed: [],
      responses: {
        served: {
          status: HttpStatus.UNAUTHORIZED,
          body: {
            code: 'AUTH_INVALID_CREDENTIALS',
            details: null,
            message: 'Invalid credentials',
            statusCode: HttpStatus.UNAUTHORIZED,
          },
        },
      },
    },
  };
  public static readonly ME_ROLES_FROM_DATABASE = {
    response: {
      status: HttpStatus.OK,
      body: { id: '3', email: 'viewer@example.com', roles: [{ id: '3', name: 'viewer' }] },
    },
    state: {
      changed: [],
      responses: {
        roles: {
          status: HttpStatus.FORBIDDEN,
          body: {
            code: 'FORBIDDEN',
            details: null,
            message: 'Insufficient permissions',
            statusCode: HttpStatus.FORBIDDEN,
          },
        },
      },
    },
  };
  public static readonly ME_UNAUTHORIZED = {
    response: {
      status: HttpStatus.UNAUTHORIZED,
      body: {
        code: 'UNAUTHORIZED',
        details: null,
        message: 'Unauthorized',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
    },
    state: { changed: [] },
  };
  public static readonly LOGIN_PADDED_EMAIL = {
    response: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
    state: { changed: [] },
  };
  public static readonly LOGIN_MALFORMED_JSON = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: {
      changed: [],
      rootLoggerWarnCalls: [
        [
          expect.objectContaining({
            method: 'POST',
            status: HttpStatus.BAD_REQUEST,
            url: '/api/auth/login',
          }),
          'Response with error',
        ],
      ],
    },
  };
  public static readonly LOGIN_BODY_TOO_LARGE = {
    response: {
      status: HttpStatus.PAYLOAD_TOO_LARGE,
      body: {
        code: 'PAYLOAD_TOO_LARGE',
        details: null,
        message: 'request entity too large',
        statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
      },
    },
    state: {
      changed: [],
      rootLoggerWarnCalls: [
        [
          expect.objectContaining({
            method: 'POST',
            status: HttpStatus.PAYLOAD_TOO_LARGE,
            url: '/api/auth/login',
          }),
          'Response with error',
        ],
      ],
    },
  };
  public static readonly LOGIN_UNKNOWN_FIELD = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'role', messages: ['property role should not exist'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly LOGIN_SIMULTANEOUS = {
    statuses: Array.from({ length: 12 }, () => HttpStatus.OK),
    state: { changed: [] },
  };
  public static readonly LOGIN_OVERLOADED = {
    response: {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      body: {
        code: 'SERVICE_UNAVAILABLE',
        details: null,
        message: 'Too many password checks at once, retry later',
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      },
      retryAfter: '1',
    },
    state: {
      changed: [],
      responses: {
        createUser: {
          status: HttpStatus.SERVICE_UNAVAILABLE,
          body: {
            code: 'SERVICE_UNAVAILABLE',
            details: null,
            message: 'Too many password checks at once, retry later',
            statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          },
          retryAfter: '1',
        },
        occupying: [
          { status: HttpStatus.UNAUTHORIZED },
          { status: HttpStatus.UNAUTHORIZED },
          { status: HttpStatus.UNAUTHORIZED },
          { status: HttpStatus.UNAUTHORIZED },
        ],
        served: { status: HttpStatus.UNAUTHORIZED },
      },
    },
  };
  public static readonly ME_DISABLED_MEANWHILE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'AUTH_USER_NOT_FOUND',
        details: null,
        message: 'User 3 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: ['table staff_user'] },
  };
}
