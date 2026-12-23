import request from 'supertest';

import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { QueueE2EExpected } from './queue.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class QueueE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): QueueE2E {
    return new QueueE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/queues', () => {
      it('should list the queues with their job counts, by name', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        await this.ctx.drainQueue(ProductStockPostSubtractQueue.NAME);
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/queues')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });
    });
  }

  public getFailedJobs(): void {
    describe('GET /api/queues/:queueName/jobs/failed', () => {
      it('should answer a page of the failed jobs with the reason and the instants of the failure', async () => {
        const job = await this.ctx.failLedgerRecord({
          operationKey: 'e2e-queue:1',
          subjectType: 'product',
          subjectId: '200',
          action: 'product-created',
          actorType: 'staff-user',
          actorId: '2',
          payload: {},
          occurredAt: '2026-01-06T08:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000009',
        });

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .get('/api/queues/ledger-append/jobs/failed')
            .query({ page: 1, limit: 10 })
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(QueueE2EExpected.GET_FAILED_JOBS_SUCCESS);
          expect(changed).toEqual({});
          expect(response.body.data[0].id).toEqual(job.id);
        } finally {
          await job.remove();
        }
      });

      it('should answer null for the times a failed job has lost', async () => {
        const job = await this.ctx.failLedgerRecord({
          operationKey: 'e2e-queue:timeless',
          subjectType: 'product',
          subjectId: '200',
          action: 'product-created',
          actorType: 'staff-user',
          actorId: '2',
          payload: {},
          occurredAt: '2026-01-06T08:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000009',
        });
        await this.ctx.redis.hdel(
          this.ctx.ledgerAppendQueue.toKey(String(job.id)),
          'processedOn',
          'finishedOn',
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .get('/api/queues/ledger-append/jobs/failed')
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const [{ processedAt, failedAt }] = response.body.data;

          expect({
            response: { status: response.status, times: [{ processedAt, failedAt }] },
          }).toEqual(QueueE2EExpected.GET_FAILED_JOBS_WITHOUT_TIMES);
          expect(changed).toEqual({});
        } finally {
          await job.remove();
        }
      });

      it('should answer the latest failure first', async () => {
        const record = {
          subjectType: 'product',
          subjectId: '200',
          action: 'product-created',
          actorType: 'staff-user',
          actorId: '2',
          payload: {},
          occurredAt: '2026-01-06T08:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000009',
        };
        const earlierJob = await this.ctx.failLedgerRecord({
          ...record,
          operationKey: 'e2e-queue:earlier',
        });
        await new Promise((resolve) => setTimeout(resolve, 10));
        const laterJob = await this.ctx.failLedgerRecord({
          ...record,
          operationKey: 'e2e-queue:later',
        });

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .get('/api/queues/ledger-append/jobs/failed')
            .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: { total: response.body.total } },
          }).toEqual(QueueE2EExpected.GET_FAILED_JOBS_LATEST_FIRST);
          expect(changed).toEqual({});
          const { data } = response.body as { data: { id: string }[] };

          expect(data.map(({ id }) => id)).toEqual([laterJob.id, earlierJob.id]);
        } finally {
          await earlierJob.remove();
          await laterJob.remove();
        }
      });

      it('should refuse an unknown queue with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/queues/unknown/jobs/failed')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.GET_FAILED_JOBS_UNKNOWN_QUEUE);
        expect(changed).toEqual({});
      });

      it('should answer an empty page of the default size for a queue without failures', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/queues/product-stock-post-subtract/jobs/failed')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.GET_FAILED_JOBS_EMPTY);
        expect(changed).toEqual({});
      });
    });
  }

  public retryFailedJob(): void {
    describe('POST /api/queues/:queueName/jobs/failed/:jobId/retry', () => {
      it('should return a failed record to the queue', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const job = await this.ctx.failLedgerRecord({
          operationKey: 'e2e-queue:2',
          subjectType: 'product',
          subjectId: '201',
          action: 'product-archived',
          actorType: 'staff-user',
          actorId: '2',
          payload: { sku: 'SKU-0004', previousStatus: 'active' },
          occurredAt: '2026-01-06T09:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000010',
        });
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post(`/api/queues/ledger-append/jobs/failed/${job.id}/retry`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const jobState = await job.getState();
        const ledgerAppendQueueFailedCount = await this.ctx.ledgerAppendQueue.getFailedCount();
        const ledgerAppendQueueData = await this.ctx.extractQueueData<ILedgerAppendQueuePayload>(
          LedgerAppendQueue.NAME,
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            jobState,
            ledgerAppendQueueFailedCount,
            queues: { ledgerAppend: ledgerAppendQueueData },
          },
        }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_SUCCESS);
        expect(changed).toEqual({ queues: ['ledger-append'] });
      });

      it('should refuse a job that is not failed with 409 QUEUE_JOB_NOT_FAILED', async () => {
        const job = await this.ctx.ledgerAppendQueue.add(
          'ledger-append',
          {
            operationKey: 'e2e-queue:3',
            subjectType: 'product',
            subjectId: '202',
            action: 'product-created',
            actorType: 'staff-user',
            actorId: '2',
            payload: {},
            occurredAt: '2026-01-06T10:00:00.000Z',
            correlationId: 'e2e00000-0000-4000-8000-000000000011',
          },
          { delay: 60000 },
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post(`/api/queues/ledger-append/jobs/failed/${job.id}/retry`)
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_NOT_FAILED);
          expect(changed).toEqual({});
          expect(response.body.message).toEqual(
            `Job ${job.id} of queue ledger-append is delayed, not failed`,
          );
        } finally {
          await job.remove();
        }
      });

      it('should refuse an unknown job with 404 QUEUE_JOB_NOT_FOUND', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/queues/ledger-append/jobs/failed/999999/retry')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_UNKNOWN_JOB);
        expect(changed).toEqual({});
      });

      it('should refuse an unknown queue with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/queues/unknown/jobs/failed/1/retry')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_UNKNOWN_QUEUE);
        expect(changed).toEqual({});
      });

      it('should answer 414 to a job id longer than the 100 characters of a route parameter', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post(`/api/queues/ledger-append/jobs/failed/${'9'.repeat(101)}/retry`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_LONG_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public deleteFailedJob(): void {
    describe('DELETE /api/queues/:queueName/jobs/failed/:jobId', () => {
      it('should delete a failed job', async () => {
        const job = await this.ctx.failLedgerRecord({
          operationKey: 'e2e-queue:4',
          subjectType: 'product',
          subjectId: '203',
          action: 'product-created',
          actorType: 'staff-user',
          actorId: '2',
          payload: {},
          occurredAt: '2026-01-06T11:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000012',
        });
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete(`/api/queues/ledger-append/jobs/failed/${job.id}`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const jobState = await job.getState();
        const ledgerAppendQueueFailedCount = await this.ctx.ledgerAppendQueue.getFailedCount();

        expect({
          response: { status: response.status, body: response.body },
          state: { jobState, ledgerAppendQueueFailedCount },
        }).toEqual(QueueE2EExpected.DELETE_FAILED_JOB_SUCCESS);
        expect(changed).toEqual({ queues: ['ledger-append'] });
      });

      it('should refuse an unknown job with 404 QUEUE_JOB_NOT_FOUND', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/queues/ledger-append/jobs/failed/999999')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.DELETE_FAILED_JOB_UNKNOWN_JOB);
        expect(changed).toEqual({});
      });

      it('should refuse to delete a job that waits with 409 and keep it', async () => {
        await this.ctx.drainQueue(LedgerAppendQueue.NAME);
        const job = await this.ctx.ledgerAppendQueue.add(LedgerAppendQueue.NAME, {
          operationKey: 'e2e-queue:5',
          subjectType: 'product',
          subjectId: '204',
          action: 'product-created',
          actorType: 'staff-user',
          actorId: '2',
          payload: {},
          occurredAt: '2026-01-06T12:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000028',
        });

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .delete(`/api/queues/ledger-append/jobs/failed/${job.id}`)
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const jobState = await job.getState();

          expect({
            response: { status: response.status, body: response.body },
            state: { jobState },
          }).toEqual({
            response: {
              status: 409,
              body: {
                code: 'QUEUE_JOB_NOT_FAILED',
                details: null,
                message: `Job ${job.id} of queue ledger-append is waiting, not failed`,
                statusCode: 409,
              },
            },
            state: { jobState: 'waiting' },
          });
          expect(changed).toEqual({});
        } finally {
          await job.remove();
        }
      });

      it('should refuse an unknown queue with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/queues/unknown/jobs/failed/1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.RETRY_FAILED_JOB_UNKNOWN_QUEUE);
        expect(changed).toEqual({});
      });

      it('should answer 414 to a job id longer than the 100 characters of a route parameter', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete(`/api/queues/ledger-append/jobs/failed/${'9'.repeat(101)}`)
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(QueueE2EExpected.DELETE_FAILED_JOB_LONG_ID);
        expect(changed).toEqual({});
      });
    });
  }
}
