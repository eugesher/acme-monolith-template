import { HttpStatus } from '@nestjs/common';
import request from 'supertest';

import type { AppE2EContext } from '../../../context/app-e2e.context';

export class RoleE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): RoleE2E {
    return new RoleE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/access/roles', () => {
      it('should list the roles with their permissions from the database', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.OK,
            body: [
              {
                id: '1',
                name: 'admin',
                permissionCodes: [
                  'access:manage',
                  'ledger:read',
                  'order:read',
                  'order:write',
                  'product:archive',
                  'product:read',
                  'product:restock',
                  'product:write',
                  'queue:delete',
                  'queue:read',
                  'queue:retry',
                  'tag:read',
                  'tag:write',
                ],
              },
              {
                id: '2',
                name: 'editor',
                permissionCodes: [
                  'ledger:read',
                  'order:read',
                  'order:write',
                  'product:archive',
                  'product:read',
                  'product:restock',
                  'product:write',
                  'tag:read',
                  'tag:write',
                ],
              },
              {
                id: '3',
                name: 'viewer',
                permissionCodes: [
                  'ledger:read',
                  'order:read',
                  'product:read',
                  'queue:read',
                  'tag:read',
                ],
              },
            ],
          },
        });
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
          'SELECT name FROM staff_role WHERE id = ?',
          [id],
        );
        const staffRolePermissionsData = await this.ctx.dataSource.query(
          'SELECT code FROM staff_role_permissions WHERE role_id = ? ORDER BY code',
          [id],
        );

        return { staff_role: staffRoleData, staff_role_permissions: staffRolePermissionsData };
      };

      it('should create a role with its permissions and answer 201', async () => {
        try {
          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ name: 'auditor', permissionCodes: ['ledger:read', 'order:read'] });

          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { status: response.status, body: response.body },
            state: { database: storedRoleData },
          }).toEqual({
            response: {
              status: HttpStatus.CREATED,
              body: {
                id: expect.stringMatching(/^\d+$/),
                name: 'auditor',
                permissionCodes: ['ledger:read', 'order:read'],
              },
            },
            state: {
              database: {
                staff_role: [{ name: 'auditor' }],
                staff_role_permissions: [{ code: 'ledger:read' }, { code: 'order:read' }],
              },
            },
          });
        } finally {
          await removeRole();
        }
      });

      it('should create a role with an empty permission list', async () => {
        try {
          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ name: 'auditor', permissionCodes: [] });

          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { status: response.status, body: response.body },
            state: { database: storedRoleData },
          }).toEqual({
            response: {
              status: HttpStatus.CREATED,
              body: { id: expect.stringMatching(/^\d+$/), name: 'auditor', permissionCodes: [] },
            },
            state: {
              database: { staff_role: [{ name: 'auditor' }], staff_role_permissions: [] },
            },
          });
        } finally {
          await removeRole();
        }
      });

      it('should refuse a taken name with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ name: 'admin', permissionCodes: [] });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.CONFLICT,
            body: {
              code: 'AUTH_ROLE_NAME_TAKEN',
              details: null,
              message: 'Role name admin is already taken',
              statusCode: HttpStatus.CONFLICT,
            },
          },
        });
      });
    });
  }

  public reassignPermissions(): void {
    describe('PUT /api/access/roles/:roleId/permissions', () => {
      it('should reassign the permissions and refuse the same token at once', async () => {
        const getLedger = () =>
          request(this.ctx.app.getHttpServer())
            .get('/api/ledger')
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });
        const arrangedLedgerResponse = await getLedger();

        try {
          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ permissionCodes: ['product:write'] });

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
          }).toEqual({
            arranged: { ledgerResponse: { status: HttpStatus.OK } },
            response: {
              status: HttpStatus.OK,
              body: { id: '3', name: 'viewer', permissionCodes: ['product:write'] },
            },
            state: {
              responses: {
                ledger: {
                  status: HttpStatus.FORBIDDEN,
                  body: {
                    code: 'FORBIDDEN',
                    details: null,
                    message: 'Insufficient permissions',
                    statusCode: HttpStatus.FORBIDDEN,
                  },
                },
              },
              database: { staff_role_permissions: [{ role_id: '3', code: 'product:write' }] },
            },
          });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM staff_role_permissions WHERE role_id = 3');
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (3, 'ledger:read'), (3, 'product:read'), (3, 'order:read'), (3, 'queue:read'), (3, 'tag:read')",
          );
        }
      });

      it('should answer 404 for an unknown role', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/access/roles/99/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ permissionCodes: ['ledger:read'] });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.NOT_FOUND,
            body: {
              code: 'AUTH_ROLE_NOT_FOUND',
              details: null,
              message: 'Role 99 was not found',
              statusCode: HttpStatus.NOT_FOUND,
            },
          },
        });
      });

      it('should clear the permissions of the role for an empty list', async () => {
        try {
          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ permissionCodes: [] });

          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { staff_role_permissions: staffRolePermissionsData } },
          }).toEqual({
            response: {
              status: HttpStatus.OK,
              body: { id: '3', name: 'viewer', permissionCodes: [] },
            },
            state: { database: { staff_role_permissions: [] } },
          });
        } finally {
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (3, 'ledger:read'), (3, 'product:read'), (3, 'order:read'), (3, 'queue:read'), (3, 'tag:read')",
          );
        }
      });
    });
  }
}
