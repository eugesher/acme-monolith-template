import request from 'supertest';

import { LedgerE2EExpected } from './ledger.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class LedgerE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): LedgerE2E {
    return new LedgerE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/ledger/entries', () => {
      it('should list the entries of one subject', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ subjectType: 'product', subjectId: '100' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(LedgerE2EExpected.GET_MANY_BY_SUBJECT);
        expect(changed).toEqual({});
      });

      it('should list the entries of one correlation id', async () => {
        await this.ctx.dataSource.query(
          "INSERT INTO ledger_entry (id, operation_key, subject_type, subject_id, action, payload, correlation_id, occurred_at, recorded_at) VALUES (490, 'e2e-ledger:1', 'product', '101', 'product-created', '{}', 'e2e00000-0000-4000-8000-000000000026', '2026-01-07 08:00:00.000', '2026-01-07 08:00:00.000')",
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .get('/api/ledger/entries')
            .query({ correlationId: 'e2e00000-0000-4000-8000-000000000026' })
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(LedgerE2EExpected.GET_MANY_BY_CORRELATION_ID);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('DELETE FROM ledger_entry WHERE id = 490');
        }
      });

      it('should list the latest entry first in the asked page window', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ page: 2, limit: 1 })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const { data, ...window } = response.body as { data: { id: string }[] };

        expect({
          response: { status: response.status, body: { ...window, ids: data.map(({ id }) => id) } },
        }).toEqual(LedgerE2EExpected.GET_MANY_SECOND_PAGE);
        expect(changed).toEqual({});
      });
    });
  }
}
