import { HttpStatus } from '@nestjs/common';

export class StartE2EExpected {
  public static readonly PRODUCTION_REQUEST_LINE = {
    response: { status: HttpStatus.OK },
    state: {
      lines: [
        {
          level: 30,
          app: expect.stringMatching(/^[a-z]+-app$/),
          msg: expect.stringMatching(/^GET \/api\/health\/ready 200 \d+ms$/),
          req: {
            method: 'GET',
            url: '/api/health/ready',
            headers: ['accept-encoding', 'connection', 'host', 'x-correlation-id'],
          },
        },
      ],
    },
  };
  public static readonly PRODUCTION_WITHOUT_REFERENCE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        statusCode: HttpStatus.NOT_FOUND,
        code: 'NOT_FOUND',
        message: 'Cannot GET /api/reference',
        details: null,
      },
    },
  };
  public static readonly LIMIT_SPENT = {
    response: {
      status: HttpStatus.TOO_MANY_REQUESTS,
      body: {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests',
        details: null,
      },
    },
    signals: ['SIGTERM'],
    state: {
      responses: { first: { status: HttpStatus.OK }, otherAddress: { status: HttpStatus.OK } },
    },
  };
  public static readonly PRODUCTION_STOP = {
    signals: ['SIGTERM'],
    exitCode: undefined,
    answer: 'refused',
  };
  public static readonly REFUSED_SETTINGS = {
    signals: [],
    exitCode: 1,
    reasons: [
      '"API_USE_API_REFERENCE" must be [false]',
      '"QUEUE_PREFIX" fails to match the required pattern: /^[a-z0-9-]+(:[a-z0-9-]+)*$/',
      '"HTTP_TRUSTED_PROXIES" has "proxy.local": list IP addresses, subnets, loopback, linklocal or uniquelocal, comma-separated',
      '"HTTP_CORS_ORIGINS" fails to match the required pattern: /^https?:\\/\\/[^\\s,/]+(,https?:\\/\\/[^\\s,/]+)*$/',
      '"LOG_LEVEL" must be one of [trace, debug, info]',
    ],
  };
  public static readonly REFUSED_DATABASE_AUTHORITY = {
    signals: [],
    exitCode: 1,
    reasons: ['self-signed certificate in certificate chain'],
  };

  private static readonly NOT_READY_RESPONSE = {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      status: 'not-ready',
      app: expect.stringMatching(/^[a-z]+-app$/),
      dependencies: {
        database: { status: 'ok', latencyMs: expect.any(Number) },
        cache: { status: 'error', latencyMs: null },
      },
    },
  };
  public static readonly WITHOUT_REDIS = {
    response: StartE2EExpected.NOT_READY_RESPONSE,
    signals: ['SIGTERM'],
    state: {
      warnings: [
        {
          level: 40,
          context: 'CacheRedisClientProvider',
          msg: 'Redis connection error, commands fail until it reconnects',
          code: 'ECONNREFUSED',
        },
        {
          level: 40,
          context: 'ThrottleRedisStorage',
          msg: 'Redis connection error, requests pass unlimited until it reconnects',
          code: 'ECONNREFUSED',
        },
      ],
    },
  };
  public static readonly REDIS_WITHOUT_TLS = {
    response: StartE2EExpected.NOT_READY_RESPONSE,
    signals: ['SIGTERM'],
  };
  public static readonly TRACING_SPANS = {
    response: { status: HttpStatus.OK },
    signals: ['SIGTERM'],
    state: {
      diagnosed: true,
      traces: [
        {
          service: expect.stringMatching(/^[a-z]+-app$/),
          environment: 'production',
          traceId: expect.stringMatching(/^[0-9a-f]{32}$/),
          name: 'cache.get',
          attributes: { 'cache.key': 'acme:health:probe', 'cache.hit': false },
          events: [],
        },
      ],
    },
  };
}
