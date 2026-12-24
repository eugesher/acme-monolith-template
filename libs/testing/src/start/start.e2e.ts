import { randomUUID } from 'crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { rootCertificates } from 'tls';

import { CACHE_REDIS_CLIENT_TOKEN } from '../cache/cache-redis-client.token';
import { E2EFaultHelper } from '../e2e/e2e-fault.helper';
import { StartE2EExpected } from './start.e2e.expected';
import { StartE2EProcess } from './start.e2e.process';
import { StartE2ETraces } from './start.e2e.traces';
import type { E2EContext } from '../e2e/e2e-context';
import type { IE2ERedis } from '../e2e/e2e-redis.interface';

interface IStartE2ECredentials {
  email: string;
  password: string;
}

interface IStartE2ETracedRequest {
  path: string;
  cacheKey: RegExp;
  credentials: IStartE2ECredentials;
}

interface IStartE2ETracedFailure extends IStartE2ETracedRequest {
  table: string;
}

interface IStartE2EFailure {
  name: string;
  arrange: string;
  restore: string;
  path: string;
  body?: object;
  credentials?: IStartE2ECredentials;
  error: { type: string; message: string; code: string; errno: number; sqlState: string };
}

export class StartE2E {
  private static readonly PRODUCTION = {
    NODE_ENV: 'production',
    LOG_LEVEL: 'info',
    API_USE_API_REFERENCE: 'false',
    JWT_SECRET: 'start-e2e-secret-at-least-32-characters-long',
    HTTP_TRUSTED_PROXIES: '',
    HTTP_CORS_ORIGINS: '',
  };
  private static readonly TRACED = { ...StartE2E.PRODUCTION, OTEL_SDK_DISABLED: 'false' };

  private constructor(
    private readonly ctx: E2EContext,
    private readonly main: () => unknown,
  ) {}

  public static of(ctx: E2EContext, main: () => unknown): StartE2E {
    return new StartE2E(ctx, main);
  }

  public production(failures: IStartE2EFailure[] = []): void {
    describe('with the settings of production', () => {
      let started: StartE2EProcess;

      beforeAll(async () => {
        started = await StartE2EProcess.run(this.main, StartE2E.PRODUCTION);
      });

      it('should log a request as one JSON line without its credentials', async () => {
        const correlationId = 'e2e00000-0000-4000-8000-000000000190';
        const arrangedState = await this.ctx.readState();

        const response = await request(started.url)
          .get('/api/health/ready')
          .set('x-correlation-id', correlationId)
          .set('authorization', 'Bearer start-e2e-token')
          .set('cookie', 'session=start-e2e-cookie');

        const changed = await this.ctx.changedSince(arrangedState);
        const lines = started.lines.filter((line) => line.correlationId === correlationId);

        expect({
          response: { status: response.status },
          state: {
            lines: lines.map(({ level, app, msg, req }) => ({
              level,
              app,
              msg,
              req: {
                method: req?.method,
                url: req?.url,
                headers: Object.keys(req?.headers ?? {}).sort(),
              },
            })),
          },
        }).toEqual(StartE2EExpected.PRODUCTION_REQUEST_LINE);
        expect(changed).toEqual({});
        expect(lines[0].app).toEqual(this.ctx.appName);
        expect(started.output).not.toContain('start-e2e-');
      });

      it('should serve no reference of the API', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(started.url).get('/api/reference');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(StartE2EExpected.PRODUCTION_WITHOUT_REFERENCE);
        expect(changed).toEqual({});
      });

      it('should count two forwarded addresses as one client without a trusted proxy', async () => {
        const firstResponse = await request(started.url)
          .get('/api/health')
          .set('X-Forwarded-For', '203.0.113.31');
        const arrangedState = await this.ctx.readState();

        const response = await request(started.url)
          .get('/api/health')
          .set('X-Forwarded-For', '203.0.113.32');

        const changed = await this.ctx.changedSince(arrangedState);
        const remaining = [firstResponse, response].map(({ headers }) =>
          Number(headers['x-ratelimit-remaining']),
        );

        expect({
          response: { status: response.status, spent: remaining[0] - remaining[1] },
        }).toEqual(StartE2EExpected.PRODUCTION_WITHOUT_TRUSTED_PROXY);
        expect(changed).toEqual({});
      });

      it('should allow no origin without HTTP_CORS_ORIGINS', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(started.url)
          .get('/api/health')
          .set('origin', 'https://app.example.test');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: {
            status: response.status,
            headers: {
              'access-control-allow-origin': response.headers['access-control-allow-origin'],
            },
          },
        }).toEqual(StartE2EExpected.PRODUCTION_WITHOUT_ORIGINS);
        expect(changed).toEqual({});
      });

      failures.forEach(({ name, arrange, restore, path, body, credentials, error }) => {
        it(`should log ${name} by its code, without the data of the statement`, async () => {
          const correlationId = randomUUID();
          const accessToken = credentials ? await StartE2E.login(started, credentials) : 'none';
          await this.ctx.dataSource.query(arrange);

          try {
            const arrangedState = await this.ctx.readState();

            const response = await request(started.url)
              .post(path)
              .set('x-correlation-id', correlationId)
              .auth(accessToken, { type: 'bearer' })
              .send(body);

            const changed = await this.ctx.changedSince(arrangedState);
            const failedLines = started.lines.filter(
              (line) => line.correlationId === correlationId && line.err?.code !== undefined,
            );
            const messages = failedLines.map(({ err }) => err?.stack.split('\n')[0]);

            expect({
              response: { status: response.status, body: response.body },
              state: {
                lines: failedLines.map(({ level, err }) => ({
                  level,
                  err: { ...err, stack: undefined },
                })),
              },
            }).toEqual(StartE2EExpected.productionFailure(error));
            expect(changed).toEqual({});
            expect([...new Set(messages)]).toEqual([`${error.type}: ${error.message}`]);
          } finally {
            await this.ctx.dataSource.query(restore);
          }
        });
      });

      it('should stop on SIGTERM and stop listening', async () => {
        const arrangedState = await this.ctx.readState();

        const signals = await started.stop();

        const changed = await this.ctx.changedSince(arrangedState);
        const answer = await fetch(`${started.url}/api/health`).catch(() => 'refused');

        expect({ signals, exitCode: started.exitCode, answer }).toEqual(
          StartE2EExpected.PRODUCTION_STOP,
        );
        expect(changed).toEqual({});
      });
    });
  }

  public limit(): void {
    it('should trust the proxies of the env file and refuse an address past THROTTLE_LIMIT with 429', async () => {
      const arrangedState = await this.ctx.readState();
      const started = await StartE2EProcess.run(this.main, {
        LOG_LEVEL: undefined,
        HTTP_TRUSTED_PROXIES: undefined,
        THROTTLE_LIMIT: '1',
      });
      const ask = async (address: string): Promise<request.Response> =>
        await request(started.url).get('/api/health').set('X-Forwarded-For', address);
      const firstResponse = await ask('203.0.113.51');

      const response = await ask('203.0.113.51');

      const otherResponse = await ask('203.0.113.52');
      const signals = await started.stop();
      const changed = await this.ctx.changedSince(arrangedState);

      expect({
        response: { status: response.status, body: response.body },
        signals,
        state: {
          responses: {
            first: { status: firstResponse.status },
            otherAddress: { status: otherResponse.status },
          },
        },
      }).toEqual(StartE2EExpected.LIMIT_SPENT);
      expect(changed).toEqual({});
      expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
    });
  }

  public tracing(): void {
    it('should export its spans to the collector', async () => {
      const startedAt = new Date();
      const arrangedState = await this.ctx.readState();
      const started = await StartE2EProcess.run(this.main, {
        ...StartE2E.TRACED,
        OTEL_DIAG_LOG_LEVEL: 'debug',
      });

      const response = await request(started.url).get('/api/health/ready');

      const signals = await started.stop();
      const changed = await this.ctx.changedSince(arrangedState);
      const traces = await StartE2ETraces.since(this.ctx.appName, startedAt);
      const diagnosed = started.output.includes('Registered a global for trace');

      expect({
        response: { status: response.status },
        signals,
        state: { diagnosed, traces },
      }).toEqual(StartE2EExpected.TRACING_SPANS);
      expect(changed).toEqual({});
      expect(traces[0].service).toEqual(this.ctx.appName);
    });
  }

  public tracingOfLog(traced: IStartE2ETracedRequest): void {
    const { path, cacheKey, credentials } = traced;

    it('should write the trace id to a log line inside a span', async () => {
      const redis = this.ctx.moduleFixture.get<IE2ERedis>(CACHE_REDIS_CLIENT_TOKEN);
      const startedAt = new Date();
      const arrangedState = await this.ctx.readState();
      const started = await StartE2EProcess.run(this.main, StartE2E.TRACED);
      const accessToken = await StartE2E.login(started, credentials);

      const response = await E2EFaultHelper.withoutRedisCommands(
        redis,
        ['get'],
        async () => await request(started.url).get(path).auth(accessToken, { type: 'bearer' }),
      );

      const signals = await started.stop();
      const changed = await this.ctx.changedSince(arrangedState);
      const traces = await StartE2ETraces.since(this.ctx.appName, startedAt);
      const lines = started.lines.filter(({ traceId }) => traceId !== undefined);

      expect({
        response: { status: response.status },
        signals,
        state: { traces, lines: lines.map(({ level, msg }) => ({ level, msg })) },
      }).toEqual(StartE2EExpected.tracingLog({ service: this.ctx.appName, cacheKey }));
      expect(changed).toEqual({});
      expect(lines[0].traceId).toEqual(traces[0].traceId);
    });
  }

  public tracingOfFailure(traced: IStartE2ETracedFailure): void {
    const { path, cacheKey, credentials, table } = traced;

    it('should export a failed statement by its code, without its data', async () => {
      const startedAt = new Date();
      const arrangedState = await this.ctx.readState();
      const started = await StartE2EProcess.run(this.main, StartE2E.TRACED);
      const accessToken = await StartE2E.login(started, credentials);

      const response = await E2EFaultHelper.withoutTable(
        this.ctx.dataSource,
        table,
        async () => await request(started.url).get(path).auth(accessToken, { type: 'bearer' }),
      );

      const signals = await started.stop();
      const changed = await this.ctx.changedSince(arrangedState);
      const traces = await StartE2ETraces.since(this.ctx.appName, startedAt);

      expect({
        response: { status: response.status },
        signals,
        state: { traces },
      }).toEqual(StartE2EExpected.tracingFailure({ service: this.ctx.appName, cacheKey }));
      expect(changed).toEqual({});
    });
  }

  public refusal(): void {
    it('should exit with code 1 and name every setting it refuses', async () => {
      const arrangedState = await this.ctx.readState();

      const started = await StartE2EProcess.run(this.main, {
        ...StartE2E.PRODUCTION,
        API_USE_API_REFERENCE: 'true',
        LOG_LEVEL: 'warn',
        QUEUE_PREFIX: 'acme queue',
        HTTP_TRUSTED_PROXIES: 'loopback,proxy.local',
        HTTP_CORS_ORIGINS: 'app.example.test',
      });

      const signals = await started.stop();
      const changed = await this.ctx.changedSince(arrangedState);
      const reasons = [...started.output.matchAll(/[A-Z_]+: ("[A-Z_]+" [^\n]+)/g)].map(
        ([, reason]) => reason,
      );

      expect({ signals, exitCode: started.exitCode, reasons }).toEqual(
        StartE2EExpected.REFUSED_SETTINGS,
      );
      expect(changed).toEqual({});
    });

    it('should exit with code 1 when the certificate of the database is of another authority', async () => {
      const directory = mkdtempSync(join(tmpdir(), 'acme-start-'));
      const caPath = join(directory, 'ca.pem');
      const setInterval = globalThis.setInterval;
      const retryDelay = jest
        .spyOn(globalThis, 'setInterval')
        .mockImplementation((work, delay, ...args) =>
          setInterval(work, Math.min(delay ?? 0, 50), ...args),
        );

      writeFileSync(caPath, rootCertificates[0]);

      try {
        const arrangedState = await this.ctx.readState();

        const started = await StartE2EProcess.run(this.main, {
          ...StartE2E.PRODUCTION,
          DATABASE_SSL_CA: caPath,
        });

        const signals = await started.stop();
        const changed = await this.ctx.changedSince(arrangedState);
        const reasons = [...started.output.matchAll(/Error: (self-signed certificate[^\n]*)/g)].map(
          ([, reason]) => reason,
        );

        expect({
          signals,
          exitCode: started.exitCode,
          reasons: [...new Set(reasons)],
        }).toEqual(StartE2EExpected.REFUSED_DATABASE_AUTHORITY);
        expect(changed).toEqual({});
      } finally {
        retryDelay.mockRestore();
        rmSync(directory, { recursive: true, force: true });
      }
    });
  }

  public withoutRedis(): void {
    it('should start while Redis is down, answer 503 for readiness, warn and stop', async () => {
      const arrangedState = await this.ctx.readState();
      const started = await StartE2EProcess.run(this.main, {
        ...StartE2E.PRODUCTION,
        REDIS_PORT: '1',
      });

      const response = await request(started.url).get('/api/health/ready');

      const signals = await started.stop();
      const changed = await this.ctx.changedSince(arrangedState);
      const warnings = started.lines
        .filter(({ msg }) => msg.startsWith('Redis connection error'))
        .map(({ level, context, msg, err }) => ({ level, context, msg, code: err?.code }));

      expect({
        response: { status: response.status, body: response.body },
        signals,
        state: {
          warnings: [...new Map(warnings.map((warning) => [warning.context, warning])).values()],
        },
      }).toEqual(StartE2EExpected.WITHOUT_REDIS);
      expect(changed).toEqual({});
    });

    it('should not fall back to a plain connection when Redis has no TLS', async () => {
      const directory = mkdtempSync(join(tmpdir(), 'acme-start-'));
      const caPath = join(directory, 'ca.pem');

      writeFileSync(caPath, rootCertificates[0]);

      try {
        const arrangedState = await this.ctx.readState();
        const started = await StartE2EProcess.run(this.main, {
          ...StartE2E.PRODUCTION,
          REDIS_TLS_CA: caPath,
        });

        const response = await request(started.url).get('/api/health/ready');

        const signals = await started.stop();
        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
          signals,
        }).toEqual(StartE2EExpected.REDIS_WITHOUT_TLS);
        expect(changed).toEqual({});
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    });
  }

  private static async login(
    started: StartE2EProcess,
    credentials: IStartE2ECredentials,
  ): Promise<string> {
    const response = await request(started.url).post('/api/auth/login').send(credentials);
    const { accessToken } = response.body as { accessToken: string };

    return accessToken;
  }
}
