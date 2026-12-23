import request from 'supertest';

import { PermissionE2EExpected } from './permission.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class PermissionE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): PermissionE2E {
    return new PermissionE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/access/permissions', () => {
      it('should list every permission code', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/permissions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(PermissionE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should refuse a caller without access:manage', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/access/permissions')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(PermissionE2EExpected.GET_MANY_FORBIDDEN);
        expect(changed).toEqual({});
      });
    });
  }
}
