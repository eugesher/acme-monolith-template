import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';

import { UserE2EExpected } from './user.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class UserE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): UserE2E {
    return new UserE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/access/users', () => {
      it('should list the users newest first with their roles and timestamps', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer the asked page of the asked size', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users?page=2&limit=3')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_MANY_SECOND_PAGE);
        expect(changed).toEqual({});
      });

      it('should answer an empty page past the last one', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users')
          .query({ page: 50, limit: 3 })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const { count, data } = response.body as { count: number; data: unknown[] };

        expect({
          response: { status: response.status, body: { count, data } },
        }).toEqual(UserE2EExpected.GET_MANY_PAST_THE_LAST_PAGE);
        expect(changed).toEqual({});
      });

      it('should name every broken rule of the query with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users?page=0&limit=101')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_MANY_INVALID_QUERY);
        expect(changed).toEqual({});
      });
    });
  }

  public getOne(): void {
    describe('GET /api/access/users/:userId', () => {
      it('should answer the user with their roles and timestamps', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users/4')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_ONE_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users/99')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_ONE_UNKNOWN_USER);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users/abc')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_ONE_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public getRoles(): void {
    describe('GET /api/access/users/:userId/roles', () => {
      it('should answer the roles of the user by id in data', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users/1/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_ROLES_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users/99/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_ROLES_UNKNOWN_USER);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/users/0/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.GET_ROLES_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public register(): void {
    describe('POST /api/access/users', () => {
      it('should create a user who can log in at once', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'new-viewer@example.com',
            password: 'new-viewer-password-please-change',
            roleIds: ['3'],
          });

        const changed = await this.ctx.changedSince(arrangedState);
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
        }).toEqual(UserE2EExpected.REGISTER_SUCCESS);
        expect(changed).toEqual({ database: ['staff_user', 'staff_user_roles'] });
        expect(staffUserData[0].id).toEqual(response.body.id);
        expect(staffUserRolesData[0].user_id).toEqual(response.body.id);
      });

      it('should refuse a role that is not stored with 422 and create no user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'unknown-role@example.com',
            password: 'unknown-role-password-please-change',
            roleIds: ['3', '99'],
          });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user WHERE email = ? ORDER BY id',
          ['unknown-role@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.REGISTER_UNKNOWN_ROLE);
        expect(changed).toEqual({});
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
        const arrangedState = await this.ctx.readState();

        const responses = await Promise.all([register(), register()]);

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT email FROM staff_user WHERE email = ? ORDER BY id',
          ['race-viewer@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT role_id FROM staff_user_roles WHERE user_id = (SELECT id FROM staff_user WHERE email = ?)',
          ['race-viewer@example.com'],
        );

        expect({
          responses: responses
            .toSorted((left, right) => left.status - right.status)
            .map(({ status, body }) => ({ status, body })),
          state: {
            database: { staff_user: staffUserData, staff_user_roles: staffUserRolesData },
          },
        }).toEqual(UserE2EExpected.REGISTER_RACE);
        expect(changed).toEqual({ database: ['staff_user', 'staff_user_roles'] });
      });

      it('should refuse a taken email in another case with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'EDITOR@example.com',
            password: 'another-password-please-change',
            roleIds: ['3'],
          });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id, email FROM staff_user WHERE email = ? ORDER BY id',
          ['editor@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.REGISTER_EMAIL_TAKEN);
        expect(changed).toEqual({});
      });

      it('should trim a padded email before it checks it', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: '  padded@example.com ',
            password: 'padded-password-please-change',
            roleIds: [],
          });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT email FROM staff_user WHERE email = ? ORDER BY id',
          ['padded@example.com'],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.REGISTER_PADDED_EMAIL);
        expect(changed).toEqual({ database: ['staff_user'] });
      });

      it('should create a user without roles for an empty list', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: 'no-role@example.com',
            password: 'no-role-password-please-change',
            roleIds: [],
          });

        const changed = await this.ctx.changedSince(arrangedState);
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
        }).toEqual(UserE2EExpected.REGISTER_EMPTY_ROLES);
        expect(changed).toEqual({ database: ['staff_user'] });
        expect(staffUserData[0].id).toEqual(response.body.id);
      });

      it('should refuse an address the validation lets through but the domain does not with 400 and create no user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            email: '"new viewer"@example.com',
            password: 'new-viewer-password-please-change',
            roleIds: ['3'],
          });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          "SELECT id FROM staff_user WHERE email LIKE '%new viewer%'",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.REGISTER_QUOTED_EMAIL);
        expect(changed).toEqual({});
      });

      it.each([
        ['shorter than 12', 'p'.repeat(11), UserE2EExpected.REGISTER_SHORT_PASSWORD],
        ['longer than 256', 'p'.repeat(257), UserE2EExpected.REGISTER_LONG_PASSWORD],
      ])(
        'should refuse a password %s characters with 400 from validation and create no user',
        async (_case, password, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/users')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ email: 'weak-viewer@example.com', password, roleIds: ['3'] });

          const changed = await this.ctx.changedSince(arrangedState);
          const staffUserData = await this.ctx.dataSource.query(
            "SELECT id FROM staff_user WHERE email = 'weak-viewer@example.com'",
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_user: staffUserData } },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );

      it.each([
        [
          'a body of other types',
          { email: 7, password: 7, roleIds: '3' },
          UserE2EExpected.REGISTER_OTHER_TYPES,
        ],
        [
          'a body of values too long',
          {
            email: `${'e'.repeat(250)}@example.com`,
            password: 'p'.repeat(257),
            roleIds: Array.from({ length: 21 }, (_, index) => String(index + 1)),
          },
          UserE2EExpected.REGISTER_TOO_LONG,
        ],
        [
          'a role id that is not a positive integer',
          { email: 'role-id@example.com', password: 'role-id-password', roleIds: ['3', '0'] },
          UserE2EExpected.REGISTER_INVALID_ROLE_ID,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/users')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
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

  public reassignRoles(): void {
    describe('PUT /api/access/users/:userId/roles', () => {
      const staffUserRolesOf = async (userId: string): Promise<unknown> =>
        await this.ctx.dataSource.query(
          'SELECT * FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [userId],
        );

      it('should clear the roles with an empty list and answer 200', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/users/4/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ roleIds: [] });

          const changed = await this.ctx.changedSince(arrangedState);
          const staffUserRolesData = await staffUserRolesOf('4');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_user_roles: staffUserRolesData } },
          }).toEqual(UserE2EExpected.REASSIGN_ROLES_EMPTY);
          expect(changed).toEqual({ database: ['staff_user_roles'] });
        } finally {
          await this.ctx.dataSource.query(
            'INSERT INTO staff_user_roles (user_id, role_id) VALUES (4, 3)',
          );
        }
      });

      it('should apply simultaneous replacements of one user one after another', async () => {
        try {
          const reassignRoles = (roleId: string) =>
            request(this.ctx.app.getHttpServer())
              .put('/api/access/users/4/roles')
              .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
              .send({ roleIds: [roleId] });
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all(
            ['1', '2', '1', '2', '1', '2'].map((roleId) => reassignRoles(roleId)),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const staffUserRolesData = await staffUserRolesOf('4');

          expect({
            responses: responses.map(({ status }) => ({ status })),
            state: { database: { staff_user_roles: staffUserRolesData } },
          }).toEqual(UserE2EExpected.REASSIGN_ROLES_CONCURRENT);
          expect(changed).toEqual({ database: ['staff_user_roles'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_user_roles WHERE user_id = 4');
          await this.ctx.dataSource.query(
            'INSERT INTO staff_user_roles (user_id, role_id) VALUES (4, 3)',
          );
        }
      });

      it('should reassign the roles and answer 200', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/4/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2', '3'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserRolesData = await staffUserRolesOf('4');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user_roles: staffUserRolesData } },
        }).toEqual(UserE2EExpected.REASSIGN_ROLES_SUCCESS);
        expect(changed).toEqual({ database: ['staff_user_roles'] });
      });

      it('should answer 422 for a role that is not stored and change nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/4/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2', '99'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserRolesData = await staffUserRolesOf('4');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user_roles: staffUserRolesData } },
        }).toEqual(UserE2EExpected.REASSIGN_ROLES_UNKNOWN_ROLE);
        expect(changed).toEqual({});
      });

      it('should refuse an admin who would take access:manage from themselves with 409 and change nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/1/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserRolesData = await staffUserRolesOf('1');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user_roles: staffUserRolesData } },
        }).toEqual(UserE2EExpected.REASSIGN_ROLES_OWN_ACCESS_LOST);
        expect(changed).toEqual({});
      });

      it('should let an admin change their own roles while access:manage stays', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/users/1/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ roleIds: ['1', '2'] });

          const changed = await this.ctx.changedSince(arrangedState);
          const staffUserRolesData = await staffUserRolesOf('1');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_user_roles: staffUserRolesData } },
          }).toEqual(UserE2EExpected.REASSIGN_ROLES_OWN_ACCESS_KEPT);
          expect(changed).toEqual({ database: ['staff_user_roles'] });
        } finally {
          await this.ctx.dataSource.query(
            'DELETE FROM staff_user_roles WHERE user_id = 1 AND role_id = 2',
          );
        }
      });

      it('should keep one of the last two admins who take the admin role from each other at once', async () => {
        try {
          await this.makeEditorAdmin();

          const reassignRoles = (userId: string, accessToken: string) =>
            request(this.ctx.app.getHttpServer())
              .put(`/api/access/users/${userId}/roles`)
              .auth(accessToken, { type: 'bearer' })
              .send({ roleIds: ['2'] });
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([
            reassignRoles('2', this.ctx.accessTokenAsAdmin),
            reassignRoles('1', this.ctx.accessTokenAsEditor),
          ]);

          const changed = await this.ctx.changedSince(arrangedState);
          const activeManagersData = await this.activeManagers();

          expect({
            responses: { ok: responses.filter(({ ok }) => ok).length },
            state: { database: { active_managers: activeManagersData } },
          }).toEqual(UserE2EExpected.LAST_ADMINS_CONCURRENT);
          expect(changed).toEqual({ database: ['staff_user_roles'] });
        } finally {
          await this.restoreAdmins();
        }
      });

      it('should answer 404 for an unknown user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/99/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['2'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.REASSIGN_ROLES_UNKNOWN_USER);
        expect(changed).toEqual({});
      });

      it('should answer 200 for the roles the user has and keep them', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/1/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['1'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserRolesData = await staffUserRolesOf('1');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user_roles: staffUserRolesData } },
        }).toEqual(UserE2EExpected.REASSIGN_ROLES_UNCHANGED);
        expect(changed).toEqual({});
      });

      it('should answer 409 and change nothing when the admin is disabled during the change', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^INSERT INTO `staff_user_roles`/,
              action: () => this.disableAdmin(),
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .put('/api/access/users/3/roles')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
                .send({ roleIds: ['2'] }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const staffUserRolesData = await staffUserRolesOf('3');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_user_roles: staffUserRolesData } },
          }).toEqual(UserE2EExpected.REASSIGN_ROLES_DISABLED_MEANWHILE);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.restoreAdmins();
        }
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/users/abc/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ roleIds: ['3'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.REASSIGN_ROLES_INVALID_ID);
        expect(changed).toEqual({});
      });

      it.each([
        ['roles that are not a list', { roleIds: '3' }, UserE2EExpected.REASSIGN_ROLES_NOT_A_LIST],
        [
          'more than 20 roles',
          { roleIds: Array.from({ length: 21 }, (_, index) => String(index + 1)) },
          UserE2EExpected.REASSIGN_ROLES_TOO_MANY,
        ],
        [
          'a role id that is not a positive integer',
          { roleIds: ['3', '0'] },
          UserE2EExpected.REASSIGN_ROLES_INVALID_ROLE_ID,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/users/4/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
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

  public disable(): void {
    describe('POST /api/access/users/:userId/disable', () => {
      const post = (userId: string) =>
        request(this.ctx.app.getHttpServer())
          .post(`/api/access/users/${userId}/disable`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

      it('should disable a user whose token is refused from the next request', async () => {
        try {
          const meBeforeResponse = await this.getMeAsViewer();
          const arrangedState = await this.ctx.readState();

          const response = await post('3');

          const changed = await this.ctx.changedSince(arrangedState);
          const meAfterResponse = await this.getMeAsViewer();
          const staffUserData = await this.statusOf('3');

          expect({
            response: { status: response.status, body: response.body },
            state: {
              responses: {
                meBefore: { status: meBeforeResponse.status },
                meAfter: { status: meAfterResponse.status },
              },
              database: { staff_user: staffUserData },
            },
          }).toEqual(UserE2EExpected.DISABLE_SUCCESS);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.ctx.dataSource.query("UPDATE staff_user SET status = 'active' WHERE id = 3");
        }
      });

      it('should answer 200 for a user who is already disabled', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await post('4');
        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.statusOf('4');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.DISABLE_DISABLED);
        expect(changed).toEqual({});
      });

      it('should refuse an admin who disables themselves with 409 and change nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await post('1');
        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.statusOf('1');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.DISABLE_SELF);
        expect(changed).toEqual({});
      });

      it('should keep one of the last two admins who disable each other at once', async () => {
        try {
          await this.makeEditorAdmin();
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([
            post('2'),
            request(this.ctx.app.getHttpServer())
              .post('/api/access/users/1/disable')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' }),
          ]);

          const changed = await this.ctx.changedSince(arrangedState);
          const activeManagersData = await this.activeManagers();

          expect({
            responses: { ok: responses.filter(({ ok }) => ok).length },
            state: { database: { active_managers: activeManagersData } },
          }).toEqual(UserE2EExpected.LAST_ADMINS_CONCURRENT);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.restoreAdmins();
        }
      });

      it('should answer 404 for an unknown user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await post('99');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.DISABLE_UNKNOWN_USER);
        expect(changed).toEqual({});
      });

      it('should answer 409 and keep the user active when the admin is disabled during the change', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^UPDATE `staff_user`/,
              action: () => this.disableAdmin(),
            },
            async () => await post('3'),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const staffUserData = await this.statusOf('3');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_user: staffUserData } },
          }).toEqual(UserE2EExpected.DISABLE_DISABLED_MEANWHILE);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.restoreAdmins();
        }
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users/abc/disable')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.DISABLE_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public enable(): void {
    describe('POST /api/access/users/:userId/enable', () => {
      const post = (userId: string) =>
        request(this.ctx.app.getHttpServer())
          .post(`/api/access/users/${userId}/enable`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

      it('should enable a user whose token works again from the next request', async () => {
        try {
          await this.ctx.dataSource.query("UPDATE staff_user SET status = 'disabled' WHERE id = 3");

          const meBeforeResponse = await this.getMeAsViewer();
          const arrangedState = await this.ctx.readState();

          const response = await post('3');

          const changed = await this.ctx.changedSince(arrangedState);
          const meAfterResponse = await this.getMeAsViewer();
          const staffUserData = await this.statusOf('3');

          expect({
            response: { status: response.status, body: response.body },
            state: {
              responses: {
                meBefore: { status: meBeforeResponse.status },
                meAfter: { status: meAfterResponse.status },
              },
              database: { staff_user: staffUserData },
            },
          }).toEqual(UserE2EExpected.ENABLE_SUCCESS);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.ctx.dataSource.query("UPDATE staff_user SET status = 'active' WHERE id = 3");
        }
      });

      it('should answer 200 for a user who is already active', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await post('2');
        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.statusOf('2');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_user: staffUserData } },
        }).toEqual(UserE2EExpected.ENABLE_ACTIVE);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown user', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await post('99');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.ENABLE_UNKNOWN_USER);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/users/abc/enable')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(UserE2EExpected.ENABLE_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  private async makeEditorAdmin(): Promise<void> {
    await this.ctx.dataSource.query(
      'INSERT INTO staff_user_roles (user_id, role_id) VALUES (2, 1)',
    );
  }

  private async restoreAdmins(): Promise<void> {
    await this.ctx.dataSource.query("UPDATE staff_user SET status = 'active' WHERE id IN (1, 2)");
    await this.ctx.dataSource.query('DELETE FROM staff_user_roles WHERE user_id IN (1, 2)');
    await this.ctx.dataSource.query(
      'INSERT INTO staff_user_roles (user_id, role_id) VALUES (1, 1), (2, 2)',
    );
  }

  private async activeManagers(): Promise<unknown> {
    return await this.ctx.dataSource.query(
      "SELECT DISTINCT staff_user.id FROM staff_user JOIN staff_user_roles ON staff_user_roles.user_id = staff_user.id JOIN staff_role_permissions ON staff_role_permissions.role_id = staff_user_roles.role_id WHERE staff_user.status = 'active' AND staff_role_permissions.code = 'access:manage'",
    );
  }

  private async getMeAsViewer(): Promise<request.Response> {
    return await request(this.ctx.app.getHttpServer())
      .get('/api/auth/me')
      .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });
  }

  private async statusOf(userId: string): Promise<unknown> {
    return await this.ctx.dataSource.query('SELECT id, status FROM staff_user WHERE id = ?', [
      userId,
    ]);
  }

  private async disableAdmin(): Promise<void> {
    await this.ctx.dataSource.query("UPDATE staff_user SET status = 'disabled' WHERE id = 1");
  }
}
