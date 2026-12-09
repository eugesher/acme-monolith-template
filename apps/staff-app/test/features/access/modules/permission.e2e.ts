import { HttpStatus } from '@nestjs/common';
import request from 'supertest';

import type { AppE2EContext } from '../../../context/app-e2e.context';

export class PermissionE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): PermissionE2E {
    return new PermissionE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/access/permissions', () => {
      it('should list every permission code', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.OK,
            body: {
              codes: [
                'ledger:read',
                'access:manage',
                'product:read',
                'product:write',
                'product:archive',
                'product:restock',
                'order:read',
                'order:write',
                'queue:read',
                'queue:retry',
                'queue:delete',
                'tag:read',
                'tag:write',
              ],
            },
          },
        });
      });

      it('should refuse a caller without access:manage', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/permissions')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual({
          response: {
            status: HttpStatus.FORBIDDEN,
            body: {
              code: 'FORBIDDEN',
              details: null,
              message: 'Insufficient permissions',
              statusCode: HttpStatus.FORBIDDEN,
            },
          },
        });
      });
    });
  }
}
