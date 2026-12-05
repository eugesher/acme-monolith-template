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
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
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
            .send({ name: 'auditor', permissionCodes: ['ledger:read', 'order:read'] })
            .expect(HttpStatus.CREATED);

          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { body: response.body },
            db: storedRoleData,
          }).toMatchSnapshot({ response: { body: { id: expect.any(String) } } });
        } finally {
          await removeRole();
        }
      });

      it('should create a role with an empty permission list', async () => {
        try {
          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/access/roles')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ name: 'auditor', permissionCodes: [] })
            .expect(HttpStatus.CREATED);

          const storedRoleData = await storedOf(response.body.id);

          expect({
            response: { body: response.body },
            db: storedRoleData,
          }).toMatchSnapshot({ response: { body: { id: expect.any(String) } } });
        } finally {
          await removeRole();
        }
      });

      it('should refuse a taken name with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/access/roles')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ name: 'admin', permissionCodes: [] })
          .expect(HttpStatus.CONFLICT);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });
    });
  }

  public reassignPermissions(): void {
    describe('PUT /api/access/roles/:roleId/permissions', () => {
      it('should reassign the permissions and refuse the same token at once', async () => {
        try {
          const beforeResponse = await request(this.ctx.app.getHttpServer())
            .get('/api/ledger')
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
            .expect(HttpStatus.OK);

          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ permissionCodes: ['product:write'] })
            .expect(HttpStatus.OK);

          const ledgerResponse = await request(this.ctx.app.getHttpServer())
            .get('/api/ledger')
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
            .expect(HttpStatus.FORBIDDEN);

          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            before: { status: beforeResponse.status },
            response: { body: response.body },
            ledger: ledgerResponse.body,
            db: { staff_role_permissions: staffRolePermissionsData },
          }).toMatchSnapshot();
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
          .send({ permissionCodes: ['ledger:read'] })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should clear the permissions of the role for an empty list', async () => {
        try {
          const response = await request(this.ctx.app.getHttpServer())
            .put('/api/access/roles/3/permissions')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ permissionCodes: [] })
            .expect(HttpStatus.OK);

          const staffRolePermissionsData = await this.ctx.dataSource.query(
            'SELECT * FROM staff_role_permissions WHERE role_id = 3 ORDER BY code',
          );

          expect({
            response: { body: response.body },
            db: { staff_role_permissions: staffRolePermissionsData },
          }).toMatchSnapshot();
        } finally {
          await this.ctx.dataSource.query(
            "INSERT INTO staff_role_permissions (role_id, code) VALUES (3, 'ledger:read'), (3, 'product:read'), (3, 'order:read'), (3, 'queue:read'), (3, 'tag:read')",
          );
        }
      });
    });
  }
}
