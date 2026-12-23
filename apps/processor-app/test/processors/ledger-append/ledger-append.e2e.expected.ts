export class LedgerAppendE2EExpected {
  public static readonly PROCESS_SUCCESS = {
    state: {
      changed: ['table ledger_entry'],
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
      changed: ['table ledger_entry'],
      database: { ledger_entry: [{ operation_key: 'e2e-record:2', action: 'product-archived' }] },
    },
  };
  public static readonly PROCESS_FAILED_RECORD = {
    state: {
      changed: ['queue ledger-append'],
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
  public static readonly PROCESS_BLANK_OPERATION_KEY = {
    state: {
      changed: ['queue ledger-append'],
      database: { ledger_entry: [] },
      job: { failedReason: 'LedgerEntry.operationKey is required', attemptsMade: 1 },
    },
  };
  public static readonly PROCESS_BLANK_ACTION = {
    state: {
      changed: ['queue ledger-append'],
      database: { ledger_entry: [] },
      job: { failedReason: 'LedgerEntry.action is required', attemptsMade: 1 },
    },
  };
  public static readonly PROCESS_INSTANT_WITHOUT_ZONE = {
    state: {
      changed: ['queue ledger-append'],
      database: { ledger_entry: [] },
      job: {
        failedReason:
          'occurredAt must be an ISO-8601 instant with an explicit timezone offset, got 2026-01-05T10:00:00.000',
        attemptsMade: 1,
      },
    },
  };
  public static readonly PROCESS_INVALID_INSTANT = {
    state: {
      changed: ['queue ledger-append'],
      database: { ledger_entry: [] },
      job: {
        failedReason: 'occurredAt is not a valid instant: 2026-13-45T10:00:00.000Z',
        attemptsMade: 1,
      },
    },
  };
  public static readonly PROCESS_TRIMMED = {
    state: {
      changed: ['table ledger_entry'],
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
  public static readonly PROCESS_SYSTEM_RECORD = {
    state: {
      changed: ['table ledger_entry'],
      database: {
        ledger_entry: [
          {
            operation_key: 'e2e-fault:system',
            action: 'product-created',
            actor_type: 'system',
            actor_id: null,
          },
        ],
      },
    },
  };
  public static readonly PROCESS_RETRIED = {
    state: {
      changed: ['table ledger_entry'],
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
