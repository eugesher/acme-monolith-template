import request from 'supertest';

import { LedgerActionEnum, LedgerActorTypeEnum, LedgerSubjectTypeEnum } from '@acme-libs/kernel';
import { CorrelationContextHelper } from '@acme-libs/observability';
import { LedgerAppendQueue } from '@acme-core/queues';
import {
  LEDGER_CORE_PORT,
  type ILedgerAppendQueuePayload,
  type ILedgerCorePort,
} from '@acme-core/contracts/ledger';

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
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ subjectType: 'product', subjectId: '100' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          LedgerE2EExpected.GET_MANY_BY_SUBJECT,
        );
      });

      it('should refuse a malformed page with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ page: 'first' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          LedgerE2EExpected.GET_MANY_MALFORMED_PAGE,
        );
      });

      it('should refuse a limit above 100 with 400 from validation', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query({ limit: 101 })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          LedgerE2EExpected.GET_MANY_LIMIT_ABOVE_CAP,
        );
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
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/ledger/entries')
          .query(query)
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(expected);
      });

      it('should list the entries of one correlation id', async () => {
        await this.ctx.dataSource.query(
          "INSERT INTO ledger_entry (id, operation_key, subject_type, subject_id, action, payload, correlation_id, occurred_at, recorded_at) VALUES (490, 'e2e-ledger:1', 'product', '101', 'product-created', '{}', 'e2e00000-0000-4000-8000-000000000026', '2026-01-07 08:00:00.000', '2026-01-07 08:00:00.000')",
        );

        try {
          const response = await request(this.ctx.app.getHttpServer())
            .get('/api/ledger/entries')
            .query({ correlationId: 'e2e00000-0000-4000-8000-000000000026' })
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

          expect({ response: { status: response.status, body: response.body } }).toEqual(
            LedgerE2EExpected.GET_MANY_BY_CORRELATION_ID,
          );
        } finally {
          await this.ctx.dataSource.query('DELETE FROM ledger_entry WHERE id = 490');
        }
      });
    });
  }

  public enqueue(): void {
    describe('LEDGER_CORE_PORT enqueue', () => {
      it('should keep one job for a record enqueued twice under the same operation key', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const ledger = this.ctx.moduleFixture.get<ILedgerCorePort>(LEDGER_CORE_PORT);
        const record = {
          operationKey: 'e2e-enqueue:1',
          subjectType: LedgerSubjectTypeEnum.PRODUCT,
          subjectId: '100',
          action: LedgerActionEnum.PRODUCT_CREATED,
          actorType: LedgerActorTypeEnum.STAFF_USER,
          actorId: '2',
          payload: { name: 'Twice' },
          occurredAt: '2026-01-05T08:00:00.000Z',
        };

        await CorrelationContextHelper.run(async () => {
          await ledger.enqueue(record);
          await ledger.enqueue(record);
        }, 'e2e00000-0000-4000-8000-000000000019');

        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({ state: { queues: { ledgerAppend: ledgerAppendQueueData } } }).toEqual(
          LedgerE2EExpected.ENQUEUE_SAME_OPERATION_KEY,
        );
      });
    });
  }
}
