import request from 'supertest';

import { QueueE2EExpected } from './queue.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class QueueE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): QueueE2E {
    return new QueueE2E(ctx);
  }

  public retryFailedJob(): void {
    describe('POST /api/queues/:queueName/jobs/failed/:jobId/retry', () => {
      it('should return a failed record to the queue and append it once its cause is gone', async () => {
        const arrangedState = await this.ctx.readState();

        const job = await this.ctx.ledgerAppendQueue.add(
          'ledger-append',
          {
            operationKey: 'e2e-system-queue:1',
            subjectType: 'p'.repeat(65),
            subjectId: '201',
            action: 'product-archived',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            occurredAt: '2026-01-06T09:00:00.000Z',
            correlationId: 'e2e00000-0000-4000-8000-000000000025',
          },
          { attempts: 1 },
        );
        await this.ctx.pollUntil(
          () => job.isFailed(),
          (failed) => failed,
        );
        await job.updateData({ ...job.data, subjectType: 'product' });

        const response = await request(this.ctx.app.getHttpServer())
          .post(`/api/queues/ledger-append/jobs/failed/${job.id}/retry`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT * FROM ledger_entry WHERE operation_key = ?', [
              'e2e-system-queue:1',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);
        const ledgerAppendQueueFailedCount = await this.ctx.ledgerAppendQueue.getFailedCount();

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { ledger_entry: ledgerEntryData },
            ledgerAppendQueueFailedCount,
          },
        }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_SUCCESS);
        expect(changed).toEqual({ database: ['ledger_entry'] });
      });
    });
  }
}
