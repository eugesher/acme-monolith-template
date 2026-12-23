import { E2EFaultHelper } from '@acme-libs/testing';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { LedgerAppendE2EExpected } from './ledger-append.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class LedgerAppendE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): LedgerAppendE2E {
    return new LedgerAppendE2E(ctx);
  }

  public process(): void {
    describe('queue ledger-append', () => {
      it('should append the record as a ledger entry under its correlation id', async () => {
        const arrangedState = await this.ctx.readState();

        await this.ctx.ledgerAppendQueue.add('ledger-append', {
          operationKey: 'e2e-record:1',
          subjectType: 'product',
          subjectId: '100',
          action: 'product-created',
          actorType: 'staff-user',
          actorId: '2',
          payload: { sku: 'SKU-0001', name: 'Recorded product' },
          occurredAt: '2026-01-05T08:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000006',
        });
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerEntryData = await this.ctx.dataSource.query(
          'SELECT * FROM ledger_entry WHERE operation_key = ? ORDER BY id',
          ['e2e-record:1'],
        );

        expect({ state: { database: { ledger_entry: ledgerEntryData } } }).toEqual(
          LedgerAppendE2EExpected.PROCESS_SUCCESS,
        );
        expect(changed).toEqual({ database: ['ledger_entry'] });
      });

      it('should append a record replayed under the same operation key only once', async () => {
        const record = {
          operationKey: 'e2e-record:2',
          subjectType: 'product',
          subjectId: '101',
          action: 'product-archived',
          actorType: 'staff-user',
          actorId: '2',
          payload: { sku: 'SKU-0002', previousStatus: 'active' },
          occurredAt: '2026-01-05T09:00:00.000Z',
          correlationId: 'e2e00000-0000-4000-8000-000000000007',
        };

        const arrangedState = await this.ctx.readState();

        await this.ctx.ledgerAppendQueue.add('ledger-append', record);
        await this.ctx.ledgerAppendQueue.add('ledger-append', record);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerEntryData = await this.ctx.dataSource.query(
          'SELECT operation_key, action FROM ledger_entry WHERE operation_key = ? ORDER BY id',
          ['e2e-record:2'],
        );

        expect({ state: { database: { ledger_entry: ledgerEntryData } } }).toEqual(
          LedgerAppendE2EExpected.PROCESS_REPLAYED_RECORD,
        );
        expect(changed).toEqual({ database: ['ledger_entry'] });
      });

      it('should keep a record that fails its last attempt among the failed jobs', async () => {
        const arrangedState = await this.ctx.readState();

        const job = await this.ctx.ledgerAppendQueue.add(
          'ledger-append',
          {
            operationKey: 'e2e-record:3',
            subjectType: 'p'.repeat(65),
            subjectId: '102',
            action: 'product-created',
            actorType: 'staff-user',
            actorId: '2',
            payload: {},
            occurredAt: '2026-01-05T10:00:00.000Z',
            correlationId: 'e2e00000-0000-4000-8000-000000000008',
          },
          { attempts: 1 },
        );

        try {
          await this.ctx.waitFor('the record to fail', () => job.isFailed());

          const changed = await this.ctx.changedSince(arrangedState);
          const ledgerEntryData = await this.ctx.dataSource.query(
            'SELECT * FROM ledger_entry WHERE operation_key = ?',
            ['e2e-record:3'],
          );
          const ledgerAppendQueueFailedJobs = await this.ctx.ledgerAppendQueue.getFailed();

          expect({
            state: {
              database: { ledger_entry: ledgerEntryData },
              ledgerAppendQueueFailedJobs: ledgerAppendQueueFailedJobs.map(({ data }) => data),
            },
          }).toEqual(LedgerAppendE2EExpected.PROCESS_FAILED_RECORD);
          expect(changed).toEqual({ queues: ['ledger-append'] });
        } finally {
          await job.remove();
        }
      });

      it.each([
        [
          'a blank operation key',
          { operationKey: '   ' },
          LedgerAppendE2EExpected.PROCESS_BLANK_OPERATION_KEY,
        ],
        ['a blank action', { action: '   ' }, LedgerAppendE2EExpected.PROCESS_BLANK_ACTION],
        [
          'an instant without a time zone',
          { occurredAt: '2026-01-05T10:00:00.000' },
          LedgerAppendE2EExpected.PROCESS_INSTANT_WITHOUT_ZONE,
        ],
        [
          'an instant that does not exist',
          { occurredAt: '2026-13-45T10:00:00.000Z' },
          LedgerAppendE2EExpected.PROCESS_INVALID_INSTANT,
        ],
      ])('should fail a record with %s and append nothing', async (_case, change, expected) => {
        const record = { ...this.record('refused'), ...change };
        const arrangedState = await this.ctx.readState();

        const job = await this.ctx.ledgerAppendQueue.add('ledger-append', record, { attempts: 1 });

        try {
          await this.ctx.waitFor('the record to fail', () => job.isFailed());

          const changed = await this.ctx.changedSince(arrangedState);
          const failedJob = await this.ctx.ledgerAppendQueue.getJob(job.id ?? '');
          const ledgerEntryData = await this.entriesOf(record.correlationId);

          expect({
            state: {
              database: { ledger_entry: ledgerEntryData },
              job: { failedReason: failedJob?.failedReason, attemptsMade: failedJob?.attemptsMade },
            },
          }).toEqual(expected);
          expect(changed).toEqual({ queues: ['ledger-append'] });
        } finally {
          await job.remove();
        }
      });

      it('should append the record of the longest texts under the trimmed operation key and action', async () => {
        const record = {
          ...this.record('trimmed'),
          operationKey: '  e2e-fault:trimmed  ',
          action: '  product-archived  ',
        };

        const arrangedState = await this.ctx.readState();

        await this.ctx.ledgerAppendQueue.add('ledger-append', record);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerEntryData = await this.entriesOf(record.correlationId);

        await this.removeEntries();

        expect({ state: { database: { ledger_entry: ledgerEntryData } } }).toEqual(
          LedgerAppendE2EExpected.PROCESS_TRIMMED,
        );
        expect(changed).toEqual({ database: ['ledger_entry'] });
      });

      it('should append a record of the system without an actor id', async () => {
        const record = { ...this.record('system'), actorType: 'system', actorId: null };

        const arrangedState = await this.ctx.readState();

        await this.ctx.ledgerAppendQueue.add('ledger-append', record);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerEntryData = await this.entriesOf(record.correlationId);

        await this.removeEntries();

        expect({ state: { database: { ledger_entry: ledgerEntryData } } }).toEqual(
          LedgerAppendE2EExpected.PROCESS_SYSTEM_RECORD,
        );
        expect(changed).toEqual({ database: ['ledger_entry'] });
      });

      it('should append the record on the next attempt after an attempt that failed', async () => {
        const record = this.record('retried');
        const arrangedState = await this.ctx.readState();

        const job = await E2EFaultHelper.withoutTable(
          this.ctx.dataSource,
          'ledger_entry',
          async () => {
            const addedJob = await this.ctx.ledgerAppendQueue.add('ledger-append', record, {
              attempts: 2,
              backoff: { type: 'fixed', delay: 1000 },
            });

            await this.ctx.waitFor('the first attempt to fail', () => addedJob.isDelayed());

            return addedJob;
          },
        );
        const retriedJob = await this.ctx.ledgerAppendQueue.getJob(job.id ?? '');

        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const ledgerEntryData = await this.entriesOf(record.correlationId);
        const ledgerAppendQueueFailedCount = await this.ctx.ledgerAppendQueue.getFailedCount();

        await this.removeEntries();

        expect({
          state: {
            attemptsMade: retriedJob?.attemptsMade,
            database: { ledger_entry: ledgerEntryData },
            ledgerAppendQueueFailedCount,
            warnings: this.ctx.extractWarnings(),
          },
        }).toEqual(LedgerAppendE2EExpected.PROCESS_RETRIED);
        expect(changed).toEqual({ database: ['ledger_entry'] });
      });
    });
  }

  private record(name: string): ILedgerAppendQueuePayload {
    return {
      operationKey: `e2e-fault:${name}`,
      subjectType: 'product',
      subjectId: '102',
      action: 'product-created',
      actorType: 'staff-user',
      actorId: '2',
      payload: { sku: 'SKU-0003' },
      occurredAt: '2026-01-05T10:00:00.000Z',
      correlationId: 'e2e00000-0000-4000-8000-000000000030',
    };
  }

  private async entriesOf(correlationId: string | undefined): Promise<unknown> {
    return await this.ctx.dataSource.query(
      'SELECT operation_key, action, actor_type, actor_id FROM ledger_entry WHERE correlation_id = ? ORDER BY id',
      [correlationId],
    );
  }

  private async removeEntries(): Promise<void> {
    await this.ctx.dataSource.query(
      "DELETE FROM ledger_entry WHERE operation_key LIKE 'e2e-fault:%'",
    );
  }
}
