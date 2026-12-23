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

      it('should refuse a malformed page with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ page: 'first' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(LedgerE2EExpected.GET_MANY_MALFORMED_PAGE);
        expect(changed).toEqual({});
      });

      it('should refuse a limit above 100 with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ limit: 101 })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(LedgerE2EExpected.GET_MANY_LIMIT_ABOVE_CAP);
        expect(changed).toEqual({});
      });

      it.each([
        [
          'a subject type the ledger does not know',
          { subjectType: 'note' },
          LedgerE2EExpected.GET_MANY_UNKNOWN_SUBJECT_TYPE,
        ],
        [
          'a correlation id that is not a UUID',
          { correlationId: 'request-1' },
          LedgerE2EExpected.GET_MANY_MALFORMED_CORRELATION_ID,
        ],
      ])('should refuse %s with 400 from validation', async (_case, query, expected) => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query(query)
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(expected);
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

      it('should answer an empty page for a subject without entries', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ subjectType: 'product', subjectId: 'unknown' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(LedgerE2EExpected.GET_MANY_EMPTY);
        expect(changed).toEqual({});
      });

      it('should refuse a subject id without its type with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ subjectId: '100' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(LedgerE2EExpected.GET_MANY_SUBJECT_ID_ALONE);
        expect(changed).toEqual({});
      });

      it.each([
        [
          'a subject id longer than 64 characters',
          `/api/ledger/entries?subjectType=order&subjectId=${'9'.repeat(65)}`,
          LedgerE2EExpected.GET_MANY_LONG_SUBJECT_ID,
        ],
        [
          'an empty subject id',
          '/api/ledger/entries?subjectType=order&subjectId=',
          LedgerE2EExpected.GET_MANY_EMPTY_SUBJECT_ID,
        ],
        [
          'a list of subject ids',
          '/api/ledger/entries?subjectType=order&subjectId=1&subjectId=2',
          LedgerE2EExpected.GET_MANY_LIST_OF_SUBJECT_IDS,
        ],
      ])('should refuse %s with 400 from validation', async (_case, url, expected) => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get(url)
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(expected);
        expect(changed).toEqual({});
      });
    });
  }
}
