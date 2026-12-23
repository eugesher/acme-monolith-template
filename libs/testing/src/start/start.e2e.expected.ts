import { HttpStatus } from '@nestjs/common';

import { HealthE2EExpected } from '../health/health.e2e.expected';

export class StartE2EExpected {
  public static readonly PRODUCTION_REQUEST_LINE = {
    response: { status: HttpStatus.OK },
    state: {
      changed: [],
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
    state: { changed: [] },
  };
  public static readonly PRODUCTION_WITHOUT_TRUSTED_PROXY = {
    response: { status: HttpStatus.OK, spent: 1 },
    state: { changed: [] },
  };
  public static readonly PRODUCTION_WITHOUT_ORIGINS = {
    response: { status: HttpStatus.OK, headers: { 'access-control-allow-origin': undefined } },
    state: { changed: [] },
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
      changed: [],
      responses: { first: { status: HttpStatus.OK }, otherAddress: { status: HttpStatus.OK } },
    },
  };
  public static readonly PRODUCTION_STOP = {
    signals: ['SIGTERM'],
    exitCode: undefined,
    answer: 'refused',
    state: { changed: [] },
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
    state: { changed: [] },
  };
  public static readonly REFUSED_DATABASE_AUTHORITY = {
    signals: [],
    exitCode: 1,
    reasons: ['self-signed certificate in certificate chain'],
    state: { changed: [] },
  };
  public static readonly WITHOUT_REDIS = {
    response: HealthE2EExpected.READINESS_WITHOUT_CACHE.response,
    signals: ['SIGTERM'],
    state: {
      changed: [],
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
    response: HealthE2EExpected.READINESS_WITHOUT_CACHE.response,
    signals: ['SIGTERM'],
    state: { changed: [] },
  };
  public static readonly TRACING_SPANS = {
    response: { status: HttpStatus.OK },
    signals: ['SIGTERM'],
    state: {
      changed: [],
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
  public static readonly TRACING_LOG = {
    response: { status: HttpStatus.OK },
    signals: ['SIGTERM'],
    state: {
      changed: [],
      traces: [
        {
          service: 'customer-app',
          environment: 'production',
          traceId: expect.stringMatching(/^[0-9a-f]{32}$/),
          name: 'cache.wrap',
          attributes: {
            'cache.key': expect.stringMatching(/^acme:catalog:/),
            'cache.hit': false,
            'cache.error': 'read',
          },
          events: [],
        },
      ],
      lines: [{ level: 40, msg: 'Cache read failed, computing the value without caching it' }],
    },
  };
  public static readonly TRACING_FAILURE = {
    response: { status: HttpStatus.INTERNAL_SERVER_ERROR },
    signals: ['SIGTERM'],
    state: {
      changed: [],
      traces: [
        {
          service: 'customer-app',
          environment: 'production',
          traceId: expect.stringMatching(/^[0-9a-f]{32}$/),
          name: 'cache.wrap',
          attributes: { 'cache.key': expect.stringMatching(/^acme:catalog:/), 'cache.hit': false },
          events: [
            {
              'exception.type': 'ER_NO_SUCH_TABLE',
              'exception.message': 'ER_NO_SUCH_TABLE',
              'exception.stacktrace': expect.stringMatching(/^(?!.*doesn't exist)/s),
            },
          ],
        },
      ],
    },
  };

  public static productionFailure(error: object): object {
    return {
      response: {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        body: {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal Server Error',
          details: null,
        },
      },
      state: {
        changed: [],
        lines: [{ level: 50, err: error }],
      },
    };
  }
}
