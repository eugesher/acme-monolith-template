import { HttpStatus } from '@nestjs/common';

export class HealthE2EExpected {
  public static readonly LIVENESS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      headers: {
        'x-correlation-id': expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
      },
      body: {
        status: 'ok',
        app: expect.stringMatching(/^[a-z]+-app$/),
        uptimeMs: expect.any(Number),
      },
    },
    state: { changed: [] },
  };
  public static readonly LIVENESS_INBOUND_CORRELATION_ID = {
    response: {
      status: HttpStatus.OK,
      headers: { 'x-correlation-id': 'e2e00000-0000-4000-8000-000000000001' },
    },
    state: { changed: [] },
  };
  public static readonly LIVENESS_MALFORMED_CORRELATION_ID = {
    response: {
      status: HttpStatus.OK,
      headers: {
        'x-correlation-id': expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
      },
    },
    state: {
      changed: [],
      rootLoggerWarnCalls: [
        [
          {
            correlationId: expect.stringMatching(
              /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
            ),
            inboundLength: 18,
          },
          'Invalid inbound correlationId: not a UUID, a new correlationId is minted',
        ],
      ],
    },
  };
  public static readonly LIVENESS_SECURITY_HEADERS = {
    response: {
      status: HttpStatus.OK,
      headers: {
        'content-security-policy': "default-src 'none';frame-ancestors 'none'",
        'strict-transport-security': 'max-age=31536000; includeSubDomains',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'x-powered-by': undefined,
      },
    },
    state: { changed: [] },
  };
  public static readonly LIVENESS_CORS_PREFLIGHT = {
    response: {
      status: HttpStatus.NO_CONTENT,
      headers: {
        'access-control-allow-origin': 'https://app.example.test',
        'access-control-allow-methods': 'GET,HEAD,PUT,PATCH,POST,DELETE',
        'access-control-expose-headers':
          'x-correlation-id,Retry-After,Retry-After-auth,X-RateLimit-Limit,X-RateLimit-Remaining,X-RateLimit-Reset,X-RateLimit-Limit-auth,X-RateLimit-Remaining-auth,X-RateLimit-Reset-auth',
      },
    },
    state: { changed: [] },
  };
  public static readonly LIVENESS_FOREIGN_ORIGIN = {
    response: { status: HttpStatus.OK, headers: { 'access-control-allow-origin': undefined } },
    state: { changed: [] },
  };
  public static readonly READINESS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        status: 'ready',
        app: expect.stringMatching(/^[a-z]+-app$/),
        dependencies: {
          database: { status: 'ok', latencyMs: expect.any(Number) },
          cache: { status: 'ok', latencyMs: expect.any(Number) },
        },
      },
    },
    state: { changed: [] },
  };
  public static readonly LIVENESS_UNKNOWN_ROUTE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOT_FOUND',
        details: null,
        message: 'Cannot GET /api/health/unknown',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly REFERENCE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      headers: {
        'content-type': expect.stringMatching(/^text\/html/),
        'content-security-policy': expect.stringMatching(
          /^default-src 'none';script-src 'self' https:\/\/cdn\.jsdelivr\.net 'nonce-[^']+';/,
        ),
        'x-frame-options': 'DENY',
      },
    },
    state: { changed: [] },
  };
  public static readonly READINESS_WITHOUT_CACHE = {
    response: {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      body: {
        status: 'not-ready',
        app: expect.stringMatching(/^[a-z]+-app$/),
        dependencies: {
          database: { status: 'ok', latencyMs: expect.any(Number) },
          cache: { status: 'error', latencyMs: null },
        },
      },
    },
    state: { changed: [], responses: { recovered: { status: HttpStatus.OK } } },
  };
  public static readonly READINESS_WITHOUT_DATABASE = {
    response: {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      body: {
        status: 'not-ready',
        app: expect.stringMatching(/^[a-z]+-app$/),
        dependencies: {
          database: { status: 'error', latencyMs: null },
          cache: { status: 'ok', latencyMs: expect.any(Number) },
        },
      },
    },
    state: { changed: [] },
  };
}
