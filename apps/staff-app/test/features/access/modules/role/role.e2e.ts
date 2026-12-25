import request from 'supertest';

import { RoleE2EExpected } from './role.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class RoleE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): RoleE2E {
    return new RoleE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/access/roles', () => {
      it('should list the roles with their permissions from the database', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });
    });
  }

  public create(): void {
    describe('POST /api/access/roles', () => {
      const removeRole = async (): Promise<void> => {
        await this.ctx.dataSource.query('DELETE FROM staff_role WHERE name = ?', ['auditor']);
      };

      const storedOf = async (id: string): Promise<unknown> => {
        const staffRoleData = await this.ctx.dataSource.query(
          'SELECT name, description FROM staff_role WHERE id = ?',
          [id],
        );
        const staffRolePermissionsData = await this.ctx.dataSource.query(
          'SELECT code FROM staff_role_permissions WHERE role_id = ? ORDER BY code',
          [id],
        );

        return { staff_role: staffRoleData, staff_role_permissions: staffRolePermissionsData };
      };

      it('should create a role with its trimmed name, description and permissions and answer 201', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({
              name: ' auditor ',
              description: ' Reads the ledger ',
              permissionCodes: ['ledger:read', 'order:read'],
            });

          const changed = await this.ctx.changedSince(arrangedState);
          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { status: response.status, body: response.body },
            state: { database: storedRoleData },
          }).toEqual(RoleE2EExpected.CREATE_SUCCESS);
          expect(changed).toEqual({ database: ['staff_role', 'staff_role_permissions'] });
        } finally {
          await removeRole();
        }
      });

      it('should create a role with an empty permission list', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ name: 'auditor', permissionCodes: [] });

          const changed = await this.ctx.changedSince(arrangedState);
          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { status: response.status, body: response.body },
            state: { database: storedRoleData },
          }).toEqual(RoleE2EExpected.CREATE_EMPTY_PERMISSIONS);
          expect(changed).toEqual({ database: ['staff_role'] });
        } finally {
          await removeRole();
        }
      });

      it('should refuse a taken name with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ name: 'admin', permissionCodes: [] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.CREATE_NAME_TAKEN);
        expect(changed).toEqual({});
      });
    });
  }

  public getOne(): void {
    describe('GET /api/access/roles/:roleId', () => {
      it('should answer the role with its description, permissions and creation time', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles/3')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_ONE_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown role', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles/99')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_ONE_UNKNOWN_ROLE);
        expect(changed).toEqual({});
      });
    });
  }

  public getPermissions(): void {
    describe('GET /api/access/roles/:roleId/permissions', () => {
      it('should answer the permission codes of the role in data', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles/3/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_PERMISSIONS_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown role', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles/99/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_PERMISSIONS_UNKNOWN_ROLE);
        expect(changed).toEqual({});
      });
    });
  }

  public reassignPermissions(): void {
    describe('PUT /api/access/roles/:roleId/permissions', () => {
      it('should reassign the permissions and refuse the same token at once', async () => {
        const getLedger = () =>
          request(this.ctx.app.getHttpServer())
            .get('/api/ledger/entries')
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });
        const arrangedLedgerResponse = await getLedger();

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ permissionCodes: ['product:write'] });

          const changed = await this.ctx.changedSince(arrangedState);
          const ledgerResponse = await getLedger();
          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            arranged: { ledgerResponse: { status: arrangedLedgerResponse.status } },
            response: { status: response.status, body: response.body },
            state: {
              responses: { ledger: { status: ledgerResponse.status, body: ledgerResponse.body } },
              database: { staff_role_permissions: staffRolePermissionsData },
            },
          }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_SUCCESS);
          expect(changed).toEqual({ database: ['staff_role_permissions'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_role_permissions WHERE role_id = 3');
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (3, 'ledger:read'), (3, 'product:read'), (3, 'order:read'), (3, 'queue:read'), (3, 'tag:read')",
          );
        }
      });

      it('should apply simultaneous replacements of one role one after another', async () => {
        try {
          const reassignPermissions = (code: string) =>
            request(this.ctx.app.getHttpServer())
              .put('/api/access/roles/3/permissions')
              .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
              .send({ permissionCodes: [code] });
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all(
            [
              'product:write',
              'tag:write',
              'product:write',
              'tag:write',
              'product:write',
              'tag:write',
            ].map((code) => reassignPermissions(code)),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            responses: responses.map(({ status }) => ({ status })),
            state: { database: { staff_role_permissions: staffRolePermissionsData } },
          }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_CONCURRENT);
          expect(changed).toEqual({ database: ['staff_role_permissions'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_role_permissions WHERE role_id = 3');
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (3, 'ledger:read'), (3, 'product:read'), (3, 'order:read'), (3, 'queue:read'), (3, 'tag:read')",
          );
        }
      });

      it('should answer 404 for an unknown role', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/roles/99/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ permissionCodes: ['ledger:read'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_UNKNOWN_ROLE);
        expect(changed).toEqual({});
      });

      it('should refuse an admin who would take access:manage from themselves with 409 and change nothing', async () => {
        const staffRolePermissionsOf = async (): Promise<unknown> =>
          await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 1 ORDER BY code',
          );
        const arrangedStaffRolePermissionsData = await staffRolePermissionsOf();
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/roles/1/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ permissionCodes: ['ledger:read'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffRolePermissionsData = await staffRolePermissionsOf();

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_OWN_ACCESS_LOST);
        expect(changed).toEqual({});
        expect(staffRolePermissionsData).toEqual(arrangedStaffRolePermissionsData);
      });

      it('should keep one of the last two admins who take access:manage from the role of each other at once', async () => {
        try {
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (2, 'access:manage')",
          );

          const dropAccessManage = async (roleId: string, accessToken: string) => {
            const storedPermissionsData: { code: string }[] = await this.ctx.dataSource.query(
              "SELECT code FROM staff_role_permissions WHERE role_id = ? AND code <> 'access:manage'",
              [roleId],
            );

            return () =>
              request(this.ctx.app.getHttpServer())
                .put(`/api/access/roles/${roleId}/permissions`)
                .auth(accessToken, { type: 'bearer' })
                .send({ permissionCodes: storedPermissionsData.map(({ code }) => code) });
          };
          const dropFromEditor = await dropAccessManage('2', this.ctx.accessTokenAsAdmin);
          const dropFromAdmin = await dropAccessManage('1', this.ctx.accessTokenAsEditor);
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([dropFromEditor(), dropFromAdmin()]);

          const changed = await this.ctx.changedSince(arrangedState);
          const managerRolesData = await this.ctx.dataSource.query(
            "SELECT role_id FROM staff_role_permissions WHERE code = 'access:manage'",
          );

          expect({
            responses: { ok: responses.filter(({ ok }) => ok).length },
            state: { database: { staff_role_permissions: managerRolesData } },
          }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_LAST_ADMINS_CONCURRENT);
          expect(changed).toEqual({ database: ['staff_role_permissions'] });
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM staff_role_permissions WHERE code = 'access:manage'",
          );
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (1, 'access:manage')",
          );
        }
      });

      it('should clear the permissions of the role for an empty list', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ permissionCodes: [] });

          const changed = await this.ctx.changedSince(arrangedState);
          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_role_permissions: staffRolePermissionsData } },
          }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_EMPTY);
          expect(changed).toEqual({ database: ['staff_role_permissions'] });
        } finally {
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (3, 'ledger:read'), (3, 'product:read'), (3, 'order:read'), (3, 'queue:read'), (3, 'tag:read')",
          );
        }
      });

      it('should only add a permission when nothing is taken away', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({
              permissionCodes: [
                'ledger:read',
                'order:read',
                'order:write',
                'product:read',
                'queue:read',
                'tag:read',
              ],
            });

          const changed = await this.ctx.changedSince(arrangedState);
          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT code FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_role_permissions: staffRolePermissionsData } },
          }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_ADDED);
          expect(changed).toEqual({ database: ['staff_role_permissions'] });
        } finally {
          await this.ctx.dataSource.query(
            "DELETE FROM staff_role_permissions WHERE role_id = 3 AND code = 'order:write'",
          );
        }
      });
    });
  }
}
