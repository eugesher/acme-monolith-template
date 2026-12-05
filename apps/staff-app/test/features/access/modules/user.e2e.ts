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
          })
          .expect(HttpStatus.CREATED);

        const loginResponse = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({ email: 'new-viewer@example.com', password: 'new-viewer-password-please-change' })
          .expect(HttpStatus.OK);

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user WHERE email = ? ORDER BY id',
          ['new-viewer@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [response.body.id],
        );

        const actual = {
          response: { body: response.body },
          db: { staff_user: staffUserData, staff_user_roles: staffUserRolesData },
        };

        expect(actual).toMatchSnapshot({
          response: { body: { id: expect.any(String) } },
          db: {
            staff_user: [
              {
                id: expect.any(String),
                password_hash: expect.any(String),
                created_at: expect.any(Date),
              },
            ],
            staff_user_roles: [{ user_id: expect.any(String) }],
          },
        });
        expect(actual).toMatchObject({
          db: {
            staff_user: [{ id: response.body.id }],
            staff_user_roles: [{ user_id: response.body.id }],
          },
        });
        expect(response.body.id).toMatch(/^\d+$/);
        expect(actual.db.staff_user[0].password_hash).toMatch(
          /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/,
        );
        expect(loginResponse.body).toEqual({ accessToken: expect.any(String) });
      });

      it('should refuse a role that is not stored with 422 and create no user', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'unknown-role@example.com',
            password: 'unknown-role-password-please-change',
            roleIds: ['3', '99'],
          })
          .expect(HttpStatus.UNPROCESSABLE_ENTITY);

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user WHERE email = ? ORDER BY id',
          ['unknown-role@example.com'],
        );

        const actual = {
          response: { body: response.body },
          db: { staff_user: staffUserData },
        };

        expect(actual).toMatchSnapshot();
      });

      it('should let one of two simultaneous registrations with one email through and refuse the other with 409', async () => {
        const body = {
          email: 'race-viewer@example.com',
          password: 'race-viewer-password-please-change',
          roleIds: ['3'],
        };

        const responses = await Promise.all([
          request(this.ctx.app.getHttpServer())
            .post('/api/access/users')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send(body),
          request(this.ctx.app.getHttpServer())
            .post('/api/access/users')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send(body),
        ]);
        const statuses = responses.map((response) => response.status).sort();
        const refused = responses.find((response) => 'code' in response.body);

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT email FROM staff_user WHERE email = ? ORDER BY id',
          ['race-viewer@example.com'],
        );

        expect({
          statuses,
          refused: { body: refused?.body },
          db: { staff_user: staffUserData },
        }).toMatchSnapshot();
      });

      it('should refuse a taken email in another case with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'EDITOR@example.com',
            password: 'another-password-please-change',
            roleIds: ['3'],
          })
          .expect(HttpStatus.CONFLICT);

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id, email FROM staff_user WHERE email = ? ORDER BY id',
          ['editor@example.com'],
        );

        expect({
          response: { body: response.body },
          db: { staff_user: staffUserData },
        }).toMatchSnapshot();
      });

      it('should create a user without roles for an empty list', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'no-role@example.com',
            password: 'no-role-password-please-change',
            roleIds: [],
          })
          .expect(HttpStatus.CREATED);

        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id, email FROM staff_user WHERE email = ? ORDER BY id',
          ['no-role@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [response.body.id],
        );

        const actual = {
          response: { body: response.body },
          db: { staff_user: staffUserData, staff_user_roles: staffUserRolesData },
        };

        expect(actual).toMatchSnapshot({
          response: { body: { id: expect.any(String) } },
          db: { staff_user: [{ id: expect.any(String) }] },
        });
        expect(actual).toMatchObject({ db: { staff_user: [{ id: response.body.id }] } });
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
            .send({ roleIds: [] })
            .expect(HttpStatus.OK);

          const staffUserRolesData = await staffUserRolesOf('4');

          expect({
            response: { body: response.body },
            db: { staff_user_roles: staffUserRolesData },
          }).toMatchSnapshot();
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
          .send({ roleIds: ['2', '3'] })
          .expect(HttpStatus.OK);

        const staffUserRolesData = await staffUserRolesOf('4');

        expect({
          response: { body: response.body },
          db: { staff_user_roles: staffUserRolesData },
        }).toMatchSnapshot();
      });

      it('should answer 422 for a role that is not stored and change nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/4/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2', '99'] })
          .expect(HttpStatus.UNPROCESSABLE_ENTITY);

        const staffUserRolesData = await staffUserRolesOf('4');

        expect({
          response: { body: response.body },
          db: { staff_user_roles: staffUserRolesData },
        }).toMatchSnapshot();
      });

      it('should answer 404 for an unknown user', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/99/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2'] })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });
    });
  }
}
