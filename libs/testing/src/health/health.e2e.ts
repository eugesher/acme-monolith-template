import request from 'supertest';

import { CACHE_REDIS_CLIENT_TOKEN } from '../cache/cache-redis-client.token';
import { E2EFaultHelper } from '../e2e/e2e-fault.helper';
import { HealthE2EExpected } from './health.e2e.expected';
import type { E2EContext } from '../e2e/e2e-context';
import type { IE2ERedis } from '../e2e/e2e-redis.interface';

export class HealthE2E {
  private constructor(private readonly ctx: E2EContext) {}

  public static of(ctx: E2EContext): HealthE2E {
    return new HealthE2E(ctx);
  }

  public liveness(): void {
    describe('GET /api/health', () => {
      it('should report liveness and mint a correlation id', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/health');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: {
            status: response.status,
            headers: { 'x-correlation-id': response.headers['x-correlation-id'] },
            body: response.body,
          },
        }).toEqual(HealthE2EExpected.LIVENESS_SUCCESS);
        expect(changed).toEqual({});
        expect(response.body.app).toEqual(this.ctx.appName);
      });

      it('should echo an inbound correlation id', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/health')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000001');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: {
            status: response.status,
            headers: { 'x-correlation-id': response.headers['x-correlation-id'] },
          },
        }).toEqual(HealthE2EExpected.LIVENESS_INBOUND_CORRELATION_ID);
        expect(changed).toEqual({});
      });

      it('should replace an inbound correlation id that is not a UUID and warn on the root logger', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/health')
          .set('x-correlation-id', 'e2e-correlation-id');

        const changed = await this.ctx.changedSince(arrangedState);
        const rootLoggerWarnCalls = this.ctx.extractRootLoggerWarnCalls();

        expect({
          response: {
            status: response.status,
            headers: { 'x-correlation-id': response.headers['x-correlation-id'] },
          },
          state: { rootLoggerWarnCalls },
        }).toEqual(HealthE2EExpected.LIVENESS_MALFORMED_CORRELATION_ID);
        expect(changed).toEqual({});
        expect(rootLoggerWarnCalls[0][0]).toHaveProperty(
          'correlationId',
          response.headers['x-correlation-id'],
        );
      });

      it('should set the security headers of helmet', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/health');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: {
            status: response.status,
            headers: {
              'content-security-policy': response.headers['content-security-policy'],
              'strict-transport-security': response.headers['strict-transport-security'],
              'x-content-type-options': response.headers['x-content-type-options'],
              'x-frame-options': response.headers['x-frame-options'],
              'x-powered-by': response.headers['x-powered-by'],
            },
          },
        }).toEqual(HealthE2EExpected.LIVENESS_SECURITY_HEADERS);
        expect(changed).toEqual({});
      });

      it('should answer the preflight of an origin of HTTP_CORS_ORIGINS', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .options('/api/health')
          .set('origin', 'https://app.example.test')
          .set('access-control-request-method', 'GET');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: {
            status: response.status,
            headers: {
              'access-control-allow-origin': response.headers['access-control-allow-origin'],
              'access-control-allow-methods': response.headers['access-control-allow-methods'],
              'access-control-expose-headers': response.headers['access-control-expose-headers'],
            },
          },
        }).toEqual(HealthE2EExpected.LIVENESS_CORS_PREFLIGHT);
        expect(changed).toEqual({});
      });

      it('should not allow an origin outside HTTP_CORS_ORIGINS', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/health')
          .set('origin', 'https://evil.example.test');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: {
            status: response.status,
            headers: {
              'access-control-allow-origin': response.headers['access-control-allow-origin'],
            },
          },
        }).toEqual(HealthE2EExpected.LIVENESS_FOREIGN_ORIGIN);
        expect(changed).toEqual({});
      });

      it('should answer an unknown route with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/health/unknown');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(HealthE2EExpected.LIVENESS_UNKNOWN_ROUTE);
        expect(changed).toEqual({});
      });

      it('should serve the reference of the API under a policy that allows its script by nonce', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/reference');

        const changed = await this.ctx.changedSince(arrangedState);
        const policy = response.headers['content-security-policy'];
        const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];

        expect({
          response: {
            status: response.status,
            headers: {
              'content-type': response.headers['content-type'],
              'content-security-policy': policy,
              'x-frame-options': response.headers['x-frame-options'],
            },
          },
        }).toEqual(HealthE2EExpected.REFERENCE_SUCCESS);
        expect(changed).toEqual({});
        expect(response.text).toContain(`nonce="${nonce}"`);
      });
    });
  }

  public readiness(): void {
    describe('GET /api/health/ready', () => {
      it('should report readiness of the database and the cache', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/health/ready');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(HealthE2EExpected.READINESS_SUCCESS);
        expect(changed).toEqual({});
        expect(response.body.app).toEqual(this.ctx.appName);
      });

      it('should answer 503 and name the cache while it refuses to read', async () => {
        const redis = this.ctx.moduleFixture.get<IE2ERedis>(CACHE_REDIS_CLIENT_TOKEN);
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.withoutRedisCommands(
          redis,
          ['get'],
          async () => await request(this.ctx.app.getHttpServer()).get('/api/health/ready'),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const recoveredResponse = await request(this.ctx.app.getHttpServer()).get(
          '/api/health/ready',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { responses: { recovered: { status: recoveredResponse.status } } },
        }).toEqual(HealthE2EExpected.READINESS_WITHOUT_CACHE);
        expect(changed).toEqual({});
      });

      it.each([
        ['refuses the probe', () => Promise.reject(new Error('The e2e case refused the probe'))],
        [
          'is slower than the deadline of the probe',
          () => new Promise((resolve) => setTimeout(resolve, 1200)),
        ],
      ])('should answer 503 and name the database when it %s', async (_case, action) => {
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.beforeStatement(
          { dataSource: this.ctx.dataSource, pattern: /^SELECT 1$/, action },
          async () => await request(this.ctx.app.getHttpServer()).get('/api/health/ready'),
        );

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(HealthE2EExpected.READINESS_WITHOUT_DATABASE);
        expect(changed).toEqual({});
      });
    });
  }
}
