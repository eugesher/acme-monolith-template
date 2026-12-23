import { HttpStatus } from '@nestjs/common';

export class QueueE2EExpected {
  public static readonly RETRY_FAILED_JOB_SUCCESS = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: {
      changed: ['table ledger_entry'],
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: 'e2e-system-queue:1',
            subject_type: 'product',
            subject_id: '201',
            action: 'product-archived',
            actor_type: 'staff-user',
            actor_id: '2',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000025',
            occurred_at: new Date('2026-01-06T09:00:00.000Z'),
            recorded_at: expect.any(Date),
          },
        ],
      },
      ledgerAppendQueueFailedCount: 0,
    },
  };
}
