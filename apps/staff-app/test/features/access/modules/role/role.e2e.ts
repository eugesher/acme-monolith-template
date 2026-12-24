import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';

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

      it.each([
        ['name', { name: '   ', permissionCodes: [] }, RoleE2EExpected.CREATE_BLANK_NAME],
        [
          'description',
          { name: 'auditor', description: '  ', permissionCodes: [] },
          RoleE2EExpected.CREATE_BLANK_DESCRIPTION,
        ],
      ])('should refuse a blank %s with 400', async (_field, body, expected) => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send(body);

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(expected);
        expect(changed).toEqual({});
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

      it('should create a role with a name of 33 characters of two code units each', async () => {
        const name = '🔑'.repeat(33);

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ name, permissionCodes: [] });

          const changed = await this.ctx.changedSince(arrangedState);
          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { status: response.status, body: response.body },
            state: { database: storedRoleData },
          }).toEqual(RoleE2EExpected.CREATE_NAME_OF_WIDE_CHARACTERS);
          expect(changed).toEqual({ database: ['staff_role'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_role WHERE name = ?', [name]);
        }
      });

      it('should refuse an unknown permission with 400 from validation and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ name: 'auditor', permissionCodes: ['ledger:burn'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const staffRoleData = await this.ctx.dataSource.query(
          'SELECT name FROM staff_role WHERE id > 3',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { staff_role: staffRoleData } },
        }).toEqual(RoleE2EExpected.CREATE_UNKNOWN_PERMISSION);
        expect(changed).toEqual({});
      });

      it.each([
        [
          'a body of other types',
          { name: 7, description: 7, permissionCodes: 'order:read' },
          RoleE2EExpected.CREATE_OTHER_TYPES,
        ],
        [
          'a body of values too long',
          {
            name: 'n'.repeat(65),
            description: 'd'.repeat(256),
            permissionCodes: Array.from({ length: 14 }, () => 'order:read'),
          },
          RoleE2EExpected.CREATE_TOO_LONG,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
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

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles/abc')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_ONE_INVALID_ID);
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

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles/abc/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.GET_PERMISSIONS_INVALID_ID);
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

      it('should answer 200 for the permissions the role has and write nothing', async () => {
        const permissionCodes = [
          'tag:read',
          'queue:read',
          'product:read',
          'order:read',
          'ledger:read',
        ];
        const deleteRolePermissions = jest.fn(() => Promise.resolve());
        const arrangedState = await this.ctx.readState();

        const response = await E2EFaultHelper.beforeStatement(
          {
            dataSource: this.ctx.dataSource,
            pattern: /^(INSERT INTO|DELETE FROM) `staff_role_permissions`/,
            action: deleteRolePermissions,
          },
          async () =>
            await request(this.ctx.app.getHttpServer())
              .put('/api/access/roles/3/permissions')
              .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
              .send({ permissionCodes }),
        );

        const changed = await this.ctx.changedSince(arrangedState);
        const staffRolePermissionsData = await this.ctx.dataSource.query(
          'SELECT code FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { staff_role_permissions: staffRolePermissionsData },
            writes: deleteRolePermissions.mock.calls.length,
          },
        }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_UNCHANGED);
        expect(changed).toEqual({});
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

      it('should answer 409 and change nothing when the admin is disabled during the change', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^DELETE FROM `staff_role_permissions`/,
              action: () =>
                this.ctx.dataSource.query("UPDATE staff_user SET status = 'disabled' WHERE id = 1"),
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .put('/api/access/roles/3/permissions')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
                .send({ permissionCodes: ['order:write'] }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT code FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_role_permissions: staffRolePermissionsData } },
          }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_DISABLED_MEANWHILE);
          expect(changed).toEqual({ database: ['staff_user'] });
        } finally {
          await this.ctx.dataSource.query(
            "UPDATE staff_user SET status = 'active', updated_at = '2026-01-01 00:00:00' WHERE id = 1",
          );
        }
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/roles/abc/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ permissionCodes: ['order:read'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(RoleE2EExpected.REASSIGN_PERMISSIONS_INVALID_ID);
        expect(changed).toEqual({});
      });

      it.each([
        [
          'permissions that are not a list',
          { permissionCodes: 'order:read' },
          RoleE2EExpected.REASSIGN_PERMISSIONS_NOT_A_LIST,
        ],
        [
          'more permissions than there are',
          { permissionCodes: Array.from({ length: 14 }, () => 'order:read') },
          RoleE2EExpected.REASSIGN_PERMISSIONS_TOO_MANY,
        ],
        [
          'an unknown permission',
          { permissionCodes: ['order:read', 'order:burn'] },
          RoleE2EExpected.REASSIGN_PERMISSIONS_UNKNOWN,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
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
}
