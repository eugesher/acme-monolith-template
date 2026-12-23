import { spawnSync } from 'child_process';
import request from 'supertest';

import { AdminCreateE2EExpected } from './admin-create.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class AdminCreateE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): AdminCreateE2E {
    return new AdminCreateE2E(ctx);
  }

  public run(): void {
    const adminCreate = (email: string, password: string) => {
      const { status, stdout, stderr } = spawnSync(
        process.execPath,
        ['scripts/node/admin-create.ts'],
        {
          env: { ...process.env, ADMIN_EMAIL: email, ADMIN_PASSWORD: password },
          encoding: 'utf8',
        },
      );

      return { status, stdout, stderr };
    };

    describe('node scripts/node/admin-create.ts', () => {
      it('should create an administrator who logs in and manages access, under the admin role of the seed', async () => {
        const arrangedState = await this.ctx.readState();

        const result = adminCreate('First.Admin@example.com', 'first-admin-password-please-change');

        const changed = await this.ctx.changedSince(arrangedState);
        const loginResponse = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/login')
          .send({
            email: 'first.admin@example.com',
            password: 'first-admin-password-please-change',
          });
        const meResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/auth/me')
          .auth(loginResponse.body.accessToken, { type: 'bearer' });
        const rolesResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles')
          .auth(loginResponse.body.accessToken, { type: 'bearer' });
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT * FROM staff_user WHERE email = ? ORDER BY id',
          ['first.admin@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT role_id FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [staffUserData[0]?.id],
        );
        const staffRoleData = await this.ctx.dataSource.query(
          'SELECT id, name FROM staff_role WHERE name = ? ORDER BY id',
          ['admin'],
        );

        expect({
          result,
          state: {
            responses: {
              login: { status: loginResponse.status, body: loginResponse.body },
              me: { status: meResponse.status, body: meResponse.body },
              roles: { status: rolesResponse.status },
            },
            database: {
              staff_user: staffUserData,
              staff_user_roles: staffUserRolesData,
              staff_role: staffRoleData,
            },
          },
        }).toEqual(AdminCreateE2EExpected.RUN_SUCCESS);
        expect(changed).toEqual({ database: ['staff_user', 'staff_user_roles'] });
        expect(meResponse.body.id).toEqual(staffUserData[0].id);
      });

      it('should refuse a taken email and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const result = adminCreate('first.admin@example.com', 'another-password-please-change');

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id, email FROM staff_user WHERE email = ? ORDER BY id',
          ['first.admin@example.com'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          'SELECT role_id FROM staff_user_roles WHERE user_id = ? ORDER BY role_id',
          [staffUserData[0]?.id],
        );

        expect({
          result,
          state: {
            database: { staff_user: staffUserData, staff_user_roles: staffUserRolesData },
          },
        }).toEqual(AdminCreateE2EExpected.RUN_EMAIL_TAKEN);
        expect(changed).toEqual({});
      });

      it('should give another email the same admin role and create no second one', async () => {
        const arrangedState = await this.ctx.readState();

        const result = adminCreate(
          'another.admin@example.com',
          'another-admin-password-please-change',
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const staffRoleData = await this.ctx.dataSource.query(
          'SELECT id, name FROM staff_role WHERE name = ? ORDER BY id',
          ['admin'],
        );
        const staffUserRolesData = await this.ctx.dataSource.query(
          `SELECT staff_user.email, staff_user_roles.role_id
           FROM staff_user_roles
           JOIN staff_user ON staff_user.id = staff_user_roles.user_id
           WHERE staff_user.email IN (?, ?)
           ORDER BY staff_user.email`,
          ['first.admin@example.com', 'another.admin@example.com'],
        );

        expect({
          result,
          state: {
            database: { staff_role: staffRoleData, staff_user_roles: staffUserRolesData },
          },
        }).toEqual(AdminCreateE2EExpected.RUN_ROLE_REUSED);
        expect(changed).toEqual({ database: ['staff_user', 'staff_user_roles'] });
      });

      it('should refuse a password shorter than 12 characters and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const result = adminCreate('short-password@example.com', 'eleven-char');

        const changed = await this.ctx.changedSince(arrangedState);
        const staffUserData = await this.ctx.dataSource.query(
          'SELECT id FROM staff_user WHERE email = ?',
          ['short-password@example.com'],
        );

        expect({ result, state: { database: { staff_user: staffUserData } } }).toEqual(
          AdminCreateE2EExpected.RUN_PASSWORD_TOO_SHORT,
        );
        expect(changed).toEqual({});
      });

      it('should create the admin role with access:manage when there is none', async () => {
        await this.ctx.dataSource.query('UPDATE staff_role SET name = ? WHERE id = 1', [
          'seed-admin',
        ]);

        try {
          const arrangedState = await this.ctx.readState();

          const result = adminCreate(
            'second.admin@example.com',
            'second-admin-password-please-change',
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const staffRoleData = await this.ctx.dataSource.query(
            'SELECT id, name FROM staff_role WHERE name = ? ORDER BY id',
            ['admin'],
          );
          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT code FROM staff_role_permissions WHERE role_id = ? ORDER BY code',
            [staffRoleData[0]?.id],
          );
          const staffUserRolesData = await this.ctx.dataSource.query(
            `SELECT staff_role.name
             FROM staff_user_roles
             JOIN staff_user ON staff_user.id = staff_user_roles.user_id
             JOIN staff_role ON staff_role.id = staff_user_roles.role_id
             WHERE staff_user.email = ?`,
            ['second.admin@example.com'],
          );

          expect({
            result,
            state: {
              database: {
                staff_role: staffRoleData,
                staff_role_permissions: staffRolePermissionsData,
                staff_user_roles: staffUserRolesData,
              },
            },
          }).toEqual(AdminCreateE2EExpected.RUN_ROLE_CREATED);
          expect(changed).toEqual({
            database: ['staff_role', 'staff_role_permissions', 'staff_user', 'staff_user_roles'],
          });
        } finally {
          await this.ctx.dataSource.query(
            `DELETE staff_user_roles FROM staff_user_roles
             JOIN staff_user ON staff_user.id = staff_user_roles.user_id
             WHERE staff_user.email = ?`,
            ['second.admin@example.com'],
          );
          await this.ctx.dataSource.query('DELETE FROM staff_user WHERE email = ?', [
            'second.admin@example.com',
          ]);
          await this.ctx.dataSource.query(
            'DELETE staff_role_permissions FROM staff_role_permissions JOIN staff_role ON staff_role.id = staff_role_permissions.role_id WHERE staff_role.name = ?',
            ['admin'],
          );
          await this.ctx.dataSource.query('DELETE FROM staff_role WHERE name = ?', ['admin']);
          await this.ctx.dataSource.query('UPDATE staff_role SET name = ? WHERE id = 1', ['admin']);
        }
      });
    });
  }
}
