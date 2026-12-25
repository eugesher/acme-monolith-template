import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { rootCertificates } from 'tls';

import { StartE2EExpected } from './start.e2e.expected';
import { StartE2EProcess } from './start.e2e.process';
import { StartE2ETraces } from './start.e2e.traces';
import type { E2EContext } from '../e2e/e2e-context';

export class StartE2E {
  private static readonly PRODUCTION = {
    NODE_ENV: 'production',
    LOG_LEVEL: 'info',
    API_USE_API_REFERENCE: 'false',
    JWT_SECRET: 'start-e2e-secret-at-least-32-characters-long',
    HTTP_TRUSTED_PROXIES: '',
    HTTP_CORS_ORIGINS: '',
  };

  private constructor(
    private readonly ctx: E2EContext,
    private readonly main: () => unknown,
  ) {}

  public static of(ctx: E2EContext, main: () => unknown): StartE2E {
    return new StartE2E(ctx, main);
  }

  public production(): void {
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
        ...StartE2E.PRODUCTION,
        OTEL_SDK_DISABLED: 'false',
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
}
