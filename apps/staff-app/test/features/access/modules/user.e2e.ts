import { HttpStatus } from '@nestjs/common';
import request from 'supertest';

import type { AppE2EContext } from '../../../context/app-e2e.context';

export class UserE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): UserE2E {
    return new UserE2E(ctx);
  }

  public register(): void {
    describe('POST /api/access/users', () => {
      it('should create a user who can log in at once', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'new-viewer@example.com',
            password: 'new-viewer-password-please-change',
            roleIds: ['3'],
          });

        const loginResponse = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'new-viewer@example.com', password: 'new-viewer-password-please-change' });
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user WHERE email = ? ORDER BY id',
          ['new-viewer@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [response.body.id],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { login: { status: loginResponse.status, body: loginResponse.body } },
            database: { staff_user: staffUserData, staff_user_roles: staffUserRolesData },
          },
        }).toEqual({
          response: {
            status: HttpStatus.CREATED,
            body: { id: expect.stringMatching(/^\d+$/), email: 'new-viewer@example.com' },
          },
          state: {
            responses: {
              login: { status: HttpStatus.OK, body: { accessToken: expect.any(String) } },
            },
            database: {
              staff_user: [
                {
                  id: response.body.id,
                  email: 'new-viewer@example.com',
                  password_hash: expect.stringMatching(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/),
                  status: 'active',
                  created_at: expect.any(Date),
                },
              ],
              staff_user_roles: [{ user_id: response.body.id, role_id: '3' }],
            },
          },
        });
      });

      it('should refuse a role that is not stored with 422 and create no user', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'unknown-role@example.com',
            password: 'unknown-role-password-please-change',
            roleIds: ['3', '99'],
          });

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user WHERE email = ? ORDER BY id',
          ['unknown-role@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual({
          response: {
            status: HttpStatus.UNPROCESSABLE_ENTITY,
            body: {
              code: 'AUTH_ROLE_NOT_FOUND',
              details: null,
              message: 'Role 99 was not found',
              statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
            },
          },
          state: { database: { staff_user: [] } },
        });
      });

      it('should let one of two simultaneous registrations with one email through and refuse the other with 409', async () => {
        const register = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/access/users')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({
              email: 'race-viewer@example.com',
              password: 'race-viewer-password-please-change',
              roleIds: ['3'],
            });

        const responses = await Promise.all([register(), register()]);
        const sortedResponses = responses.toSorted((left, right) => left.status - right.status);

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT email FROM staff_user WHERE email = ? ORDER BY id',
          ['race-viewer@example.com'],
        );

        expect({
          responses: sortedResponses.map(({ status, body }) => ({ status, body })),
          state: { database: { staff_user: staffUserData } },
        }).toEqual({
          responses: [
            {
              status: HttpStatus.CREATED,
              body: { id: expect.stringMatching(/^\d+$/), email: 'race-viewer@example.com' },
            },
            {
              status: HttpStatus.CONFLICT,
              body: {
                code: 'AUTH_EMAIL_TAKEN',
                details: null,
                message: 'Email is already registered',
                statusCode: HttpStatus.CONFLICT,
              },
            },
          ],
          state: { database: { staff_user: [{ email: 'race-viewer@example.com' }] } },
        });
      });

      it('should refuse a taken email in another case with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'EDITOR@example.com',
            password: 'another-password-please-change',
            roleIds: ['3'],
          });

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id, email FROM staff_user WHERE email = ? ORDER BY id',
          ['editor@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual({
          response: {
            status: HttpStatus.CONFLICT,
            body: {
              code: 'AUTH_EMAIL_TAKEN',
              details: null,
              message: 'Email is already registered',
              statusCode: HttpStatus.CONFLICT,
            },
          },
          state: { database: { staff_user: [{ id: '2', email: 'editor@example.com' }] } },
        });
      });

      it('should create a user without roles for an empty list', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'no-role@example.com',
            password: 'no-role-password-please-change',
            roleIds: [],
          });

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id, email FROM staff_user WHERE email = ? ORDER BY id',
          ['no-role@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [response.body.id],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { staff_user: staffUserData, staff_user_roles: staffUserRolesData },
          },
        }).toEqual({
          response: {
            status: HttpStatus.CREATED,
            body: { id: expect.stringMatching(/^\d+$/), email: 'no-role@example.com' },
          },
          state: {
            database: {
              staff_user: [{ id: response.body.id, email: 'no-role@example.com' }],
              staff_user_roles: [],
            },
          },
        });
      });
    });
  }

  public reassignRoles(): void {
    describe('PUT /api/access/users/:userId/roles', () => {
      const staffUserRolesOf = async (userId: string): Promise<unknown> =>
        await this.ctx.dataSource.query(
          'SELECT * FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [userId],
        );

      it('should clear the roles with an empty list and answer 200', async () => {
        try {
          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/users/4/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ roleIds: [] });

          const staffUserRolesData = await staffUserRolesOf('4');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_user_roles: staffUserRolesData } },
          }).toEqual({
            response: { status: HttpStatus.OK, body: { id: '4', roleIds: [] } },
            state: { database: { staff_user_roles: [] } },
          });
        } finally {
          await this.ctx.dataSource.query(
            'INSERT INTO staff_user_roles (user_id, role_id) VALUES (4, 3)',
          );
        }
      });

      it('should reassign the roles and answer 200', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/4/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2', '3'] });

        const staffUserRolesData = await staffUserRolesOf('4');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user_roles: staffUserRolesData } },
        }).toEqual({
          response: { status: HttpStatus.OK, body: { id: '4', roleIds: ['2', '3'] } },
          state: {
            database: {
              staff_user_roles: [
                { user_id: '4', role_id: '2' },
                { user_id: '4', role_id: '3' },
              ],
            },
          },
        });
      });

      it('should answer 422 for a role that is not stored and change nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/4/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2', '99'] });

        const staffUserRolesData = await staffUserRolesOf('4');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user_roles: staffUserRolesData } },
        }).toEqual({
          response: {
            status: HttpStatus.UNPROCESSABLE_ENTITY,
            body: {
              code: 'AUTH_ROLE_NOT_FOUND',
              details: null,
              message: 'Role 99 was not found',
              statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
            },
          },
          state: {
            database: {
              staff_user_roles: [
                { user_id: '4', role_id: '2' },
                { user_id: '4', role_id: '3' },
              ],
            },
          },
        });
      });

      it('should answer 404 for an unknown user', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/99/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2'] });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.NOT_FOUND,
            body: {
              code: 'AUTH_USER_NOT_FOUND',
              details: null,
              message: 'User 99 was not found',
              statusCode: HttpStatus.NOT_FOUND,
            },
          },
        });
      });
    });
  }
}
