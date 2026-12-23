import { ConfigService } from '@nestjs/config';
import request from 'supertest';

import { E2EFaultHelper, E2EPasswordHelper } from '@acme-libs/testing';

import { AuthE2EExpected } from './auth.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class AuthE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): AuthE2E {
    return new AuthE2E(ctx);
  }

  public login(): void {
    describe('POST /api/auth/login', () => {
      it('should issue an access token of the subject alone, valid for the lifetime of this app', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'editor@example.com', password: 'editor-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);
        const meResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(response.body.accessToken, { type: 'bearer' });
        const jwtPayload = this.ctx.jwtService.verify<{
          sub: string;
          aud: string;
          iat: number;
          exp: number;
        }>(response.body.accessToken);

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { me: { status: meResponse.status, body: meResponse.body } },
            jwtPayload,
          },
        }).toEqual(AuthE2EExpected.LOGIN_SUCCESS);
        expect(changed).toEqual({});
        expect(jwtPayload.exp - jwtPayload.iat).toEqual(43_200);
      });

      it('should trim a padded email before it checks it', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.20')
          .send({ email: '  editor@example.com ', password: 'editor-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_PADDED_EMAIL);
        expect(changed).toEqual({});
      });

      it.each([
        ['a wrong password', { email: 'editor@example.com', password: 'wrong-password-123' }],
        [
          'an unknown email',
          { email: 'nobody@example.com', password: 'editor-password-please-change' },
        ],
      ])('should refuse %s with the same 401', async (_, body) => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send(body);

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_INVALID_CREDENTIALS);
        expect(changed).toEqual({});
      });

      it('should refuse a disabled user with 403', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'disabled@example.com', password: 'disabled-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_USER_DISABLED);
        expect(changed).toEqual({});
      });

      it('should refuse an empty body with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({});

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_EMPTY_BODY);
        expect(changed).toEqual({});
      });

      it('should answer 429 to an address that spends the auth limit and keep serving another address', async () => {
        const limit = this.ctx.moduleFixture
          .get(ConfigService)
          .getOrThrow<number>('THROTTLE_AUTH_LIMIT');
        const body = { email: 'nobody@example.com', password: 'editor-password-please-change' };
        const login = (ip: string) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', ip)
            .send(body);
        for (let attempt = 0; attempt < limit; attempt++) {
          await login('203.0.113.10');
        }
        const arrangedState = await this.ctx.readState();

        const response = await login('203.0.113.10');

        const changed = await this.ctx.changedSince(arrangedState);
        const servedResponse = await login('203.0.113.11');

        expect({
          response: {
            status: response.status,
            body: response.body,
            retryAfter: response.headers['retry-after-auth'],
          },
          state: {
            responses: { served: { status: servedResponse.status, body: servedResponse.body } },
          },
        }).toEqual(AuthE2EExpected.LOGIN_THROTTLED);
        expect(changed).toEqual({});
      });

      it('should refuse a body that is not JSON with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.21')
          .set('Content-Type', 'application/json')
          .send('{"email": ');

        const changed = await this.ctx.changedSince(arrangedState);
        const rootLoggerWarnCalls = this.ctx.extractRootLoggerWarnCalls();

        expect({
          response: { status: response.status, body: response.body },
          state: { rootLoggerWarnCalls },
        }).toEqual(AuthE2EExpected.LOGIN_MALFORMED_JSON);
        expect(changed).toEqual({});
      });

      it('should refuse a body above the size limit with 413', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.21')
          .send({ email: 'editor@example.com', password: 'p'.repeat(2_000_000) });

        const changed = await this.ctx.changedSince(arrangedState);
        const rootLoggerWarnCalls = this.ctx.extractRootLoggerWarnCalls();

        expect({
          response: { status: response.status, body: response.body },
          state: { rootLoggerWarnCalls },
        }).toEqual(AuthE2EExpected.LOGIN_BODY_TOO_LARGE);
        expect(changed).toEqual({});
      });

      it('should refuse a field the request does not know with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.21')
          .send({ email: 'editor@example.com', password: 'editor-password', role: 'admin' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_UNKNOWN_FIELD);
        expect(changed).toEqual({});
      });

      it('should refuse with 401 a user whose stored hash cannot be read', async () => {
        await this.ctx.dataSource.query(
          "INSERT INTO staff_user (id, email, password_hash) VALUES (910, 'broken-hash@example.com', 'not-a-hash')",
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', '203.0.113.21')
            .send({ email: 'broken-hash@example.com', password: 'not-a-hash-please' });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(AuthE2EExpected.LOGIN_INVALID_CREDENTIALS);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_user WHERE id = 910');
        }
      });

      it('should serve more simultaneous logins than it checks passwords at once', async () => {
        const login = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', '203.0.113.23')
            .send({ email: 'editor@example.com', password: 'editor-password-please-change' });

        const arrangedState = await this.ctx.readState();

        const responses = await Promise.all(Array.from({ length: 12 }, () => login()));

        const changed = await this.ctx.changedSince(arrangedState);

        expect({ statuses: responses.map(({ status }) => status) }).toEqual(
          AuthE2EExpected.LOGIN_SIMULTANEOUS,
        );
        expect(changed).toEqual({});
      });

      it('should answer 503 with Retry-After to a password check that waits too long for a free slot', async () => {
        const config = this.ctx.moduleFixture.get(ConfigService);
        const maxConcurrency = config.getOrThrow<number>('AUTH_ARGON2_MAX_CONCURRENCY');
        const queueTimeoutMs = config.getOrThrow<number>('AUTH_ARGON2_QUEUE_TIMEOUT_MS');
        const login = (email: string) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', '203.0.113.22')
            .send({ email, password: 'slow-password-please-change' });
        const createUser = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/access/users')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({
              email: 'overloaded@example.com',
              password: 'slow-password-please-change',
              roleIds: ['3'],
            });
        const measuredPasses = 50;
        await this.ctx.dataSource.query(
          "INSERT INTO staff_user (id, email, password_hash) VALUES (911, 'slow-hash@example.com', ?)",
          [E2EPasswordHelper.hashOf(measuredPasses)],
        );

        try {
          const startedAt = performance.now();
          await login('slow-hash@example.com');
          const passMs = (performance.now() - startedAt) / measuredPasses;
          await this.ctx.dataSource.query(
            'UPDATE staff_user SET password_hash = ? WHERE id = 911',
            [E2EPasswordHelper.hashOf(Math.ceil((queueTimeoutMs * 1.4) / passMs))],
          );

          const occupying = Array.from({ length: maxConcurrency }, () =>
            login('slow-hash@example.com').then(({ status }) => ({ status })),
          );
          await new Promise((resolve) => setTimeout(resolve, 500));
          const arrangedState = await this.ctx.readState();

          const [response, createUserResponse] = await Promise.all([
            login('editor@example.com'),
            createUser(),
          ]);

          const changed = await this.ctx.changedSince(arrangedState);
          const occupyingResponses = await Promise.all(occupying);
          const servedResponse = await login('editor@example.com');

          expect({
            response: {
              status: response.status,
              body: response.body,
              retryAfter: response.headers['retry-after'],
            },
            state: {
              responses: {
                createUser: {
                  status: createUserResponse.status,
                  body: createUserResponse.body,
                  retryAfter: createUserResponse.headers['retry-after'],
                },
                occupying: occupyingResponses,
                served: { status: servedResponse.status },
              },
            },
          }).toEqual(AuthE2EExpected.LOGIN_OVERLOADED);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_user WHERE id = 911');
        }
      });
    });
  }

  public me(): void {
    describe('GET /api/auth/me', () => {
      it('should take the roles from the database, not from the token claims', async () => {
        const forgedToken = this.ctx.jwtService.sign({
          sub: '3',
          roles: ['admin'],
          permissions: ['access:manage'],
        });
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(forgedToken, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const rolesResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles')
          .auth(forgedToken, { type: 'bearer' });

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { roles: { status: rolesResponse.status, body: rolesResponse.body } },
          },
        }).toEqual(AuthE2EExpected.ME_ROLES_FROM_DATABASE);
        expect(changed).toEqual({});
      });

      it('should refuse a caller without a token', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/auth/me');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.ME_UNAUTHORIZED);
        expect(changed).toEqual({});
      });

      it('should refuse the token of a disabled user', async () => {
        const token = this.ctx.jwtService.sign({ sub: '4' });
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.ME_UNAUTHORIZED);
        expect(changed).toEqual({});
      });

      it('should refuse the token of a customer signed with the secret of this app', async () => {
        const token = this.ctx.jwtService.sign({ sub: '101' });
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.ME_UNAUTHORIZED);
        expect(changed).toEqual({});
      });

      it('should refuse the token of a staff user issued for the customer audience', async () => {
        const token = this.ctx.jwtService.sign({ sub: '2' }, { audience: 'customer' });
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.ME_UNAUTHORIZED);
        expect(changed).toEqual({});
      });

      it('should answer 404 when the user is disabled between the token check and the read', async () => {
        let reads = 0;

        try {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^SELECT .* FROM `staff_user` /,
              action: async () => {
                reads += 1;

                if (reads === 2) {
                  await this.ctx.dataSource.query(
                    "UPDATE staff_user SET status = 'disabled' WHERE id = 3",
                  );
                }
              },
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .get('/api/auth/me')
                .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(AuthE2EExpected.ME_DISABLED_MEANWHILE);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.ctx.dataSource.query(
            "UPDATE staff_user SET status = 'active', updated_at = '2026-01-01 00:00:00' WHERE id = 3",
          );
        }
      });

      it.each([
        ['a token signed with another secret', { secret: 'another-secret-of-thirty-two-chars' }],
        ['an expired token', { expiresIn: -10 }],
      ])('should refuse %s with 401', async (_case, options) => {
        const token = this.ctx.jwtService.sign({ sub: '2' }, options);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.ME_UNAUTHORIZED);
        expect(changed).toEqual({});
      });
    });
  }
}
