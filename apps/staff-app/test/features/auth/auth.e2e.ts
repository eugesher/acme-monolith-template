import { ConfigService } from '@nestjs/config';
import request from 'supertest';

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
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'editor@example.com', password: 'editor-password-please-change' });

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
        expect(jwtPayload.exp - jwtPayload.iat).toEqual(43_200);
      });

      it('should trim a padded email before it checks it', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.20')
          .send({ email: '  editor@example.com ', password: 'editor-password-please-change' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.LOGIN_PADDED_EMAIL,
        );
      });

      it.each([
        ['a wrong password', { email: 'editor@example.com', password: 'wrong-password-123' }],
        [
          'an unknown email',
          { email: 'nobody@example.com', password: 'editor-password-please-change' },
        ],
      ])('should refuse %s with the same 401', async (_, body) => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send(body);

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.LOGIN_INVALID_CREDENTIALS,
        );
      });

      it('should refuse a disabled user with 403', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'disabled@example.com', password: 'disabled-password-please-change' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.LOGIN_USER_DISABLED,
        );
      });

      it('should refuse an empty body with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({});

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.LOGIN_EMPTY_BODY,
        );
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

        const response = await login('203.0.113.10');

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

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(forgedToken, { type: 'bearer' });

        const rolesResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles')
          .auth(forgedToken, { type: 'bearer' });

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { roles: { status: rolesResponse.status, body: rolesResponse.body } },
          },
        }).toEqual(AuthE2EExpected.ME_ROLES_FROM_DATABASE);
      });

      it('should refuse a caller without a token', async () => {
        const response = await request(this.ctx.app.getHttpServer()).get('/api/auth/me');

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.ME_UNAUTHORIZED,
        );
      });

      it('should refuse the token of a disabled user', async () => {
        const token = this.ctx.jwtService.sign({ sub: '4' });

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.ME_UNAUTHORIZED,
        );
      });

      it('should refuse the token of a customer signed with the secret of this app', async () => {
        const token = this.ctx.jwtService.sign({ sub: '101' });

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.ME_UNAUTHORIZED,
        );
      });

      it('should refuse the token of a staff user issued for the customer audience', async () => {
        const token = this.ctx.jwtService.sign({ sub: '2' }, { audience: 'customer' });

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(token, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          AuthE2EExpected.ME_UNAUTHORIZED,
        );
      });
    });
  }
}
