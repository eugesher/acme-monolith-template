import { HttpStatus } from '@nestjs/common';

export class AuthE2EExpected {
  public static readonly REGISTER_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: { id: expect.stringMatching(/^\d+$/), email: 'eve@example.com' },
    },
    state: {
      responses: {
        login: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
        me: {
          status: HttpStatus.OK,
          body: { id: expect.stringMatching(/^\d+$/), email: 'eve@example.com' },
        },
      },
      database: {
        customer: [
          {
            id: expect.stringMatching(/^\d+$/),
            email: 'eve@example.com',
            password_hash: expect.stringMatching(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/),
            status: 'active',
            created_at: expect.any(Date),
          },
        ],
      },
      queues: {
        ledgerAppend: [
          {
            action: 'customer-registered',
            actorType: 'customer',
            actorId: expect.stringMatching(/^\d+$/),
            subjectType: 'customer',
            subjectId: expect.stringMatching(/^\d+$/),
            operationKey: expect.stringMatching(/^customer-registered:\d+$/),
            correlationId: 'e2e00000-0000-4000-8000-000000000002',
            payload: {},
            occurredAt: expect.any(String),
          },
        ],
      },
    },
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
    state: { database: { customer: [{ id: '101', email: 'ann@example.com' }] } },
  };
  public static readonly REGISTER_RACE = {
    responses: [
      {
        status: HttpStatus.CREATED,
        body: { id: expect.stringMatching(/^\d+$/), email: 'gina@example.com' },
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
    state: {
      database: { customer: [{ email: 'gina@example.com' }] },
      queues: { ledgerAppend: ['customer-registered'] },
    },
  };
  public static readonly REGISTER_MALFORMED_EMAIL = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: { fields: [{ field: 'email', messages: ['email must be an email'] }] },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { database: { customer: [] } },
  };
  public static readonly REGISTER_OVERLOADED = {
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
      responses: {
        login: {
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
      },
    },
  };
  public static readonly LOGIN_SUCCESS = {
    response: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
    state: {
      responses: { me: { status: HttpStatus.OK, body: { id: '101', email: 'ann@example.com' } } },
      jwtPayload: { sub: '101', aud: 'customer', iat: expect.any(Number), exp: expect.any(Number) },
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
  };
  public static readonly LOGIN_CUSTOMER_DISABLED = {
    response: {
      status: HttpStatus.FORBIDDEN,
      body: {
        code: 'AUTH_USER_DISABLED',
        details: null,
        message: 'Customer 104 is disabled',
        statusCode: HttpStatus.FORBIDDEN,
      },
    },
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
  };
}
