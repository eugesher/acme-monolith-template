export class IdempotencyPurgeE2EExpected {
  public static readonly ON_APPLICATION_BOOTSTRAP_PURGE_SCHEDULER = {
    state: {
      idempotencyPurgeQueueJobSchedulers: [{ key: 'idempotency-purge', pattern: '*/5 * * * *' }],
    },
  };
  public static readonly PROCESS_EXPIRED_KEYS = {
    state: {
      changed: ['table idempotency_key'],
      database: { idempotency_key: [{ idempotency_key: 'e2e-purge-fresh', status: 'completed' }] },
    },
  };
  public static readonly PROCESS_STUCK_IN_FLIGHT_KEYS = {
    state: {
      changed: ['table idempotency_key'],
      database: {
        idempotency_key: [
          { idempotency_key: 'e2e-stuck-completed', status: 'completed' },
          { idempotency_key: 'e2e-stuck-fresh', status: 'in_flight' },
        ],
      },
    },
  };
  public static readonly PROCESS_FAILED_THEN_PURGED = {
    state: {
      changed: ['table idempotency_key'],
      failedCount: 0,
      kept: [{ idempotency_key: 'e2e-faulty-expired' }],
      purged: [],
      warnings: [
        {
          message: 'Idempotency purge failed, the next tick retries',
          error: "Table 'acme_db.idempotency_key' doesn't exist",
        },
      ],
    },
  };
}
