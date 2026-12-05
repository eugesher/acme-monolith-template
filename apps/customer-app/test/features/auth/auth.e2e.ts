import { ConfigService } from '@nestjs/config';
import request from 'supertest';

import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendProcessorPayload } from '@acme-core/contracts/ledger';

import type { AppE2EContext } from '../../context/app-e2e.context';

export class AuthE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): AuthE2E {
    return new AuthE2E(ctx);
  }

  public register(): void {
    describe('POST /api/auth/register', () => {
      it('should create a customer who logs in and enqueue the ledger record of the registration with the email under the correlation id', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000002')
          .send({ email: 'Eve@Example.com', password: 'eve-password-please-change' });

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
        const ledgerAppendQueueData =
          await this.ctx.extractQueueData<ILedgerAppendProcessorPayload>(LedgerAppendQueue.NAME);

        const actual = {
          response: { status: response.status, body: response.body },
          state: {
            responses: {
              login: { status: loginResponse.status, body: loginResponse.body },
              me: { status: meResponse.status, body: meResponse.body },
            },
            database: { customer: customerData },
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        };

        expect(actual).toMatchSnapshot({
          response: { body: { id: expect.stringMatching(/^\d+$/) } },
          state: {
            responses: {
              login: { body: { accessToken: expect.any(String) } },
              me: { body: { id: expect.stringMatching(/^\d+$/) } },
            },
            database: {
              customer: [
                {
                  id: expect.stringMatching(/^\d+$/),
                  password_hash: expect.stringMatching(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/),
                  created_at: expect.any(Date),
                },
              ],
            },
            queues: {
              ledgerAppend: [
                {
                  subjectId: expect.stringMatching(/^\d+$/),
                  operationKey: expect.stringMatching(/^customer-registered:\d+$/),
                  occurredAt: expect.any(String),
                },
              ],
            },
          },
        });
        expect(actual).toMatchObject({
          state: {
            responses: { me: { body: { id: response.body.id } } },
            database: { customer: [{ id: response.body.id }] },
            queues: {
              ledgerAppend: [
                {
                  subjectId: response.body.id,
                  operationKey: `customer-registered:${response.body.id}`,
                },
              ],
            },
          },
        });
      });

      it('should refuse a taken email in another case with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .send({ email: 'ANN@example.com', password: 'another-password-please-change' });

        const customerData = await this.ctx.dataSource.query(
          'SELECT id, email FROM customer WHERE email = ? ORDER BY id',
          ['ann@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { customer: customerData } },
        }).toMatchSnapshot();
      });

      it('should let one of two simultaneous sign-ups with one email through and refuse the other with 409', async () => {
        const register = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/auth/register')
            .send({ email: 'gina@example.com', password: 'gina-password-please-change' });

        const responses = await Promise.all([register(), register()]);
        const sortedResponses = responses.toSorted((left, right) => left.status - right.status);

        const customerData = await this.ctx.dataSource.query(
          'SELECT email FROM customer WHERE email = ? ORDER BY id',
          ['gina@example.com'],
        );

        expect({
          responses: sortedResponses.map(({ status, body }) => ({ status, body })),
          state: { database: { customer: customerData } },
        }).toMatchSnapshot({
          responses: [{ body: { id: expect.stringMatching(/^\d+$/) } }, {}],
        });
      });

      it('should refuse a malformed email with 400 from validation and store nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .send({ email: 'frank', password: 'frank-password-please-change' });

        const customerData = await this.ctx.dataSource.query(
          'SELECT id FROM customer WHERE email LIKE ? ORDER BY id',
          ['frank%'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { customer: customerData } },
        }).toMatchSnapshot();
      });
    });
  }

  public login(): void {
    describe('POST /api/auth/login', () => {
      it('should issue an access token of the subject alone, valid for the lifetime of this app', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'ann@example.com', password: 'ann-password-please-change' });

        const meResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(response.body.accessToken, { type: 'bearer' });

        const payload = this.ctx.jwtService.verify<{ aud: string; iat: number; exp: number }>(
          response.body.accessToken,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { me: { status: meResponse.status, body: meResponse.body } },
            accessToken: {
              claims: Object.keys(payload).sort(),
              audience: payload.aud,
              lifetime: payload.exp - payload.iat,
            },
          },
        }).toMatchSnapshot({
          response: { body: { accessToken: expect.any(String) } },
        });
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
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send(body);

        expect({ response: { status: response.status, body: response.body } }).toMatchSnapshot();
      });

      it('should refuse a disabled customer with 403', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'dora@example.com', password: 'dora-password-please-change' });

        expect({ response: { status: response.status, body: response.body } }).toMatchSnapshot();
      });

      it('should answer 429 to an address that spends the auth limit and keep serving another address', async () => {
        const limit = this.ctx.moduleFixture
          .get(ConfigService)
          .getOrThrow<number>('THROTTLE_AUTH_LIMIT');
        const body = { email: 'nobody@example.com', password: 'ann-password-please-change' };

        for (let attempt = 0; attempt < limit; attempt++) {
          await request(this.ctx.app.getHttpServer())
            .post('/api/auth/login')
            .set('X-Forwarded-For', '203.0.113.20')
            .send(body);
        }

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.20')
          .send(body);
        const otherResponse = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.21')
          .send(body);

        expect({
          response: {
            status: response.status,
            body: response.body,
            retryAfter: response.headers['retry-after-auth'],
          },
          state: {
            responses: { other: { status: otherResponse.status, body: otherResponse.body } },
          },
        }).toMatchSnapshot({
          response: { retryAfter: expect.stringMatching(/^[1-9]\d*$/) },
        });
      });
    });
  }

  public me(): void {
    describe('GET /api/auth/me', () => {
      it('should refuse a caller without a token', async () => {
        const response = await request(this.ctx.app.getHttpServer()).get('/api/auth/me');

        expect({ response: { status: response.status, body: response.body } }).toMatchSnapshot();
      });

      it('should refuse the token of a disabled customer', async () => {
        const token = this.ctx.jwtService.sign({ sub: '104' });

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toMatchSnapshot();
      });

      it('should refuse the token of a staff user signed with the secret of this app', async () => {
        const token = this.ctx.jwtService.sign({ sub: '1' });

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toMatchSnapshot();
      });

      it('should refuse the token of a customer issued for the staff audience', async () => {
        const token = this.ctx.jwtService.sign({ sub: '101' }, { audience: 'staff' });

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toMatchSnapshot();
      });
    });
  }
}
