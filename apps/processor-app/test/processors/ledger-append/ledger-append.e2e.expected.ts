export class LedgerAppendE2EExpected {
  public static readonly PROCESS_SUCCESS = {
    state: {
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: 'e2e-record:1',
            subject_type: 'product',
            subject_id: '100',
            action: 'product-created',
            actor_type: 'staff-user',
            actor_id: '2',
            payload: { sku: 'SKU-0001', name: 'Recorded product' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000006',
            occurred_at: new Date('2026-01-05T08:00:00.000Z'),
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly PROCESS_REPLAYED_RECORD = {
    state: {
      database: { ledger_entry: [{ operation_key: 'e2e-record:2', action: 'product-archived' }] },
    },
  };
  public static readonly PROCESS_FAILED_RECORD = {
    state: {
      database: { ledger_entry: [] },
      ledgerAppendQueueFailedJobs: [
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
      ],
    },
  };
  public static readonly PROCESS_TRIMMED = {
    state: {
      database: {
        ledger_entry: [
          {
            operation_key: 'e2e-fault:trimmed',
            action: 'product-archived',
            actor_type: 'staff-user',
            actor_id: '2',
          },
        ],
      },
    },
  };
  public static readonly PROCESS_RETRIED = {
    state: {
      attemptsMade: 1,
      database: {
        ledger_entry: [
          {
            operation_key: 'e2e-fault:retried',
            action: 'product-created',
            actor_type: 'staff-user',
            actor_id: '2',
          },
        ],
      },
      ledgerAppendQueueFailedCount: 0,
      warnings: [
        {
          message: 'Ledger record failed, Bull retries the job',
          error: "Table 'acme_db.ledger_entry' doesn't exist",
          attempt: 1,
          attempts: 2,
        },
      ],
    },
  };
}
