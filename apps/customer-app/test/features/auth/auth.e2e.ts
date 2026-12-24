import { ConfigService } from '@nestjs/config';
import request from 'supertest';

import { E2EFaultHelper, E2EPasswordHelper } from '@acme-libs/testing';
import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { AuthE2EExpected } from './auth.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class AuthE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): AuthE2E {
    return new AuthE2E(ctx);
  }

  public register(): void {
    describe('POST /api/auth/register', () => {
      it('should create a customer who logs in and enqueue the ledger record of the registration with the email under the correlation id', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000002')
          .send({ email: 'Eve@Example.com', password: 'eve-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);
        const loginResponse = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'eve@example.com', password: 'eve-password-please-change' });
        const meResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(loginResponse.body.accessToken, { type: 'bearer' });
        const customerData = await this.ctx.dataSource.query(
          'SELECT * FROM customer WHERE email = ? ORDER BY id',
          ['eve@example.com'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: {
              login: { status: loginResponse.status, body: loginResponse.body },
              me: { status: meResponse.status, body: meResponse.body },
            },
            database: { customer: customerData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(AuthE2EExpected.REGISTER_SUCCESS);
        expect(changed).toEqual({ database: ['customer'], queues: ['ledger-append'] });
        expect(meResponse.body.id).toEqual(response.body.id);
        expect(customerData[0].id).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].subjectId).toEqual(response.body.id);
        expect(ledgerAppendQueueData[0].operationKey).toEqual(
          `customer-registered:${response.body.id}`,
        );
      });

      it('should refuse a taken email in another case with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .send({ email: 'ANN@example.com', password: 'another-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);
        const customerData = await this.ctx.dataSource.query(
          'SELECT id, email FROM customer WHERE email = ? ORDER BY id',
          ['ann@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { customer: customerData } },
        }).toEqual(AuthE2EExpected.REGISTER_EMAIL_TAKEN);
        expect(changed).toEqual({});
      });

      it('should let one of two simultaneous sign-ups with one email through and refuse the other with 409', async () => {
        const register = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/auth/register')
            .send({ email: 'gina@example.com', password: 'gina-password-please-change' });
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const responses = await Promise.all([register(), register()]);

        const changed = await this.ctx.changedSince(arrangedState);
        const customerData = await this.ctx.dataSource.query(
          'SELECT email FROM customer WHERE email = ? ORDER BY id',
          ['gina@example.com'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          responses: responses
            .toSorted((left, right) => left.status - right.status)
            .map(({ status, body }) => ({ status, body })),
          state: {
            database: { customer: customerData },
            queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
          },
        }).toEqual(AuthE2EExpected.REGISTER_RACE);
        expect(changed).toEqual({ database: ['customer'], queues: ['ledger-append'] });
      });

      it('should refuse a malformed email with 400 from validation and store nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .send({ email: 'frank', password: 'frank-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);
        const customerData = await this.ctx.dataSource.query(
          'SELECT id FROM customer WHERE email LIKE ? ORDER BY id',
          ['frank%'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { customer: customerData } },
        }).toEqual(AuthE2EExpected.REGISTER_MALFORMED_EMAIL);
        expect(changed).toEqual({});
      });

      it('should trim a padded email before it checks it', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .set('X-Forwarded-For', '203.0.113.20')
          .send({ email: '  hana@example.com ', password: 'hana-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);
        const customerData = await this.ctx.dataSource.query(
          'SELECT email FROM customer WHERE email = ? ORDER BY id',
          ['hana@example.com'],
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { customer: customerData },
            queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
          },
        }).toEqual(AuthE2EExpected.REGISTER_PADDED_EMAIL);
        expect(changed).toEqual({ database: ['customer'], queues: ['ledger-append'] });
      });

      it('should create a customer with a quoted address', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .set('X-Forwarded-For', '203.0.113.30')
          .send({ email: '"iris moon"@example.com', password: 'iris-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);
        const customerData = await this.ctx.dataSource.query(
          "SELECT email FROM customer WHERE email LIKE '%iris%'",
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { customer: customerData },
            queues: { ledgerAppend: ledgerAppendQueueData.map(({ action }) => action) },
          },
        }).toEqual(AuthE2EExpected.REGISTER_QUOTED_EMAIL);
        expect(changed).toEqual({ database: ['customer'], queues: ['ledger-append'] });
      });

      it.each([
        ['shorter than 12', 'p'.repeat(11), AuthE2EExpected.REGISTER_SHORT_PASSWORD],
        ['longer than 256', 'p'.repeat(257), AuthE2EExpected.REGISTER_LONG_PASSWORD],
      ])(
        'should refuse a password %s characters with 400 from validation and store nothing',
        async (_case, password, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/auth/register')
            .set('X-Forwarded-For', '203.0.113.30')
            .send({ email: 'jack@example.com', password });

          const changed = await this.ctx.changedSince(arrangedState);
          const customerData = await this.ctx.dataSource.query(
            "SELECT id FROM customer WHERE email = 'jack@example.com'",
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { customer: customerData } },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );

      it('should register while the queue of the ledger and the throttle counter refuse their commands', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.withoutRedisCommands(
          this.ctx.redis,
          ['eval', 'evalsha'],
          async () =>
            await request(this.ctx.app.getHttpServer())
              .post('/api/auth/register')
              .set('X-Forwarded-For', '203.0.113.30')
              .send({ email: 'kate@example.com', password: 'kate-password-please-change' }),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const customerData = await this.ctx.dataSource.query(
          "SELECT email, status FROM customer WHERE email = 'kate@example.com'",
        );
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { customer: customerData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(AuthE2EExpected.REGISTER_WITHOUT_LEDGER_QUEUE);
        expect(changed).toEqual({ database: ['customer'] });
      });

      it('should answer 500 and queue nothing when the customer table is missing', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.withoutTable(
          this.ctx.dataSource,
          'customer',
          async () =>
            await request(this.ctx.app.getHttpServer())
              .post('/api/auth/register')
              .set('X-Forwarded-For', '203.0.113.30')
              .send({ email: 'liam@example.com', password: 'liam-password-please-change' }),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { queues: { ledgerAppend: ledgerAppendQueueData } },
        }).toEqual(AuthE2EExpected.REGISTER_TABLE_MISSING);
        expect(changed).toEqual({});
      });

      it.each([
        ['a body of other types', { email: 7, password: 7 }, AuthE2EExpected.REGISTER_OTHER_TYPES],
        [
          'an email too long',
          { email: `${'e'.repeat(250)}@example.com`, password: 'long-email-password' },
          AuthE2EExpected.REGISTER_LONG_EMAIL,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/auth/register')
            .set('X-Forwarded-For', '203.0.113.41')
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );

      it('should answer 503 with Retry-After to a sign-up and a login that wait too long for a free password slot', async () => {
        const config = this.ctx.moduleFixture.get(ConfigService);
        const maxConcurrency = config.getOrThrow<number>('AUTH_ARGON2_MAX_CONCURRENCY');
        const queueTimeoutMs = config.getOrThrow<number>('AUTH_ARGON2_QUEUE_TIMEOUT_MS');
        const send = (route: string, email: string) =>
          request(this.ctx.app.getHttpServer())
            .post(`/api/auth/${route}`)
            .set('X-Forwarded-For', '203.0.113.24')
            .send({ email, password: 'slow-password-please-change' });
        const measuredPasses = 50;
        await this.ctx.dataSource.query(
          "INSERT INTO customer (id, email, password_hash) VALUES (911, 'slow-hash@example.com', ?)",
          [E2EPasswordHelper.hashOf(measuredPasses)],
        );

        try {
          const startedAt = performance.now();
          await send('login', 'slow-hash@example.com');
          const passMs = (performance.now() - startedAt) / measuredPasses;
          await this.ctx.dataSource.query('UPDATE customer SET password_hash = ? WHERE id = 911', [
            E2EPasswordHelper.hashOf(Math.ceil((queueTimeoutMs * 1.4) / passMs)),
          ]);

          const occupying = Array.from({ length: maxConcurrency }, () =>
            send('login', 'slow-hash@example.com').then(({ status }) => ({ status })),
          );
          await new Promise((resolve) => setTimeout(resolve, 500));
          const arrangedState = await this.ctx.readState();

          const [response, loginResponse] = await Promise.all([
            send('register', 'overloaded@example.com'),
            send('login', 'ann@example.com'),
          ]);

          const changed = await this.ctx.changedSince(arrangedState);
          const occupyingResponses = await Promise.all(occupying);

          expect({
            response: {
              status: response.status,
              body: response.body,
              retryAfter: response.headers['retry-after'],
            },
            state: {
              responses: {
                login: {
                  status: loginResponse.status,
                  body: loginResponse.body,
                  retryAfter: loginResponse.headers['retry-after'],
                },
                occupying: occupyingResponses,
              },
            },
          }).toEqual(AuthE2EExpected.REGISTER_OVERLOADED);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('DELETE FROM customer WHERE id = 911');
        }
      });
    });
  }

  public login(): void {
    describe('POST /api/auth/login', () => {
      it('should issue an access token of the subject alone, valid for the lifetime of this app', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'ann@example.com', password: 'ann-password-please-change' });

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
        expect(jwtPayload.exp - jwtPayload.iat).toEqual(604_800);
      });

      it.each([
        ['a wrong password', { email: 'ann@example.com', password: 'wrong-password-123' }],
        [
          'an unknown email',
          { email: 'nobody@example.com', password: 'ann-password-please-change' },
        ],
        [
          'the credentials of a staff user',
          { email: 'editor@example.com', password: 'editor-password-please-change' },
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

      it('should refuse a disabled customer with 403', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'dora@example.com', password: 'dora-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_CUSTOMER_DISABLED);
        expect(changed).toEqual({});
      });

      it('should answer 429 to an address that spends the auth limit and keep serving another address', async () => {
        const limit = this.ctx.moduleFixture
          .get(ConfigService)
          .getOrThrow<number>('THROTTLE_AUTH_LIMIT');
        const body = { email: 'nobody@example.com', password: 'ann-password-please-change' };
        const login = (ip: string) =>
          request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', ip)
            .send(body);
        for (let attempt = 0; attempt < limit; attempt++) {
          await login('203.0.113.20');
        }
        const arrangedState = await this.ctx.readState();

        const response = await login('203.0.113.20');

        const changed = await this.ctx.changedSince(arrangedState);
        const servedResponse = await login('203.0.113.21');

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

      it('should serve an address past the auth limit while the throttle counter is unavailable', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.withoutRedisCommands(
          this.ctx.redis,
          ['eval', 'evalsha'],
          async () =>
            await request(this.ctx.app.getHttpServer())
              .post('/api/auth/login')
              .set('X-Forwarded-For', '203.0.113.20')
              .send({ email: 'nobody@example.com', password: 'ann-password-please-change' }),
        );

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_INVALID_CREDENTIALS);
        expect(changed).toEqual({});
      });

      it('should refuse a quoted address nobody registered with the same 401', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.31')
          .send({ email: '"ann ann"@example.com', password: 'ann-password-please-change' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_INVALID_CREDENTIALS);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed body with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.31')
          .send({ email: 'ann', password: '' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.LOGIN_MALFORMED_BODY);
        expect(changed).toEqual({});
      });

      it.each([
        ['a body of other types', { email: 7, password: 7 }, AuthE2EExpected.LOGIN_OTHER_TYPES],
        [
          'a body of values too long',
          { email: `${'e'.repeat(250)}@example.com`, password: 'p'.repeat(257) },
          AuthE2EExpected.LOGIN_TOO_LONG,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', '203.0.113.41')
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );
    });
  }

  public me(): void {
    describe('GET /api/auth/me', () => {
      it('should refuse a caller without a token', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer()).get('/api/auth/me');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(AuthE2EExpected.ME_UNAUTHORIZED);
        expect(changed).toEqual({});
      });

      it('should refuse the token of a disabled customer', async () => {
        const token = this.ctx.jwtService.sign({ sub: '104' });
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

      it('should refuse a valid token of an unknown customer', async () => {
        const token = this.ctx.jwtService.sign({ sub: '999' });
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

      it('should refuse the token of a customer issued for the staff audience', async () => {
        const token = this.ctx.jwtService.sign({ sub: '101' }, { audience: 'staff' });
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

      it.each([
        ['a token signed with another secret', { secret: 'another-secret-of-thirty-two-chars' }],
        ['an expired token', { expiresIn: -10 }],
      ])('should refuse %s with 401', async (_case, options) => {
        const token = this.ctx.jwtService.sign({ sub: '101' }, options);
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
