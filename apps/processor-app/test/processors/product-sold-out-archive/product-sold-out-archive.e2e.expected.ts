export class ProductSoldOutArchiveE2EExpected {
  public static readonly ON_APPLICATION_BOOTSTRAP_ARCHIVE_SCHEDULER = {
    state: {
      productSoldOutArchiveQueueJobSchedulers: [
        { key: 'product-sold-out-archive', pattern: '*/5 * * * *' },
      ],
    },
  };
  public static readonly PROCESS_SOLD_OUT_PRODUCTS = {
    state: {
      changed: ['cache acme:catalog:v2:page:1:limit:20', 'table ledger_entry', 'table product'],
      database: {
        product: [
          { id: '190', status: 'archived', version: 2 },
          { id: '191', status: 'archived', version: 2 },
          { id: '192', status: 'active', version: 1 },
          { id: '193', status: 'draft', version: 1 },
        ],
        ledger_entry: [
          {
            operation_key: 'product-archived:190:2',
            action: 'product-archived',
            actor_type: 'system',
            actor_id: null,
            payload: { sku: 'E2E-SOLD-OUT', previousStatus: 'active' },
            correlation_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          },
          {
            operation_key: 'product-archived:191:2',
            action: 'product-archived',
            actor_type: 'system',
            actor_id: null,
            payload: { sku: 'E2E-NEVER-STOCKED', previousStatus: 'active' },
            correlation_id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          },
        ],
      },
    },
  };
  public static readonly PROCESS_NEXT_RUN = {
    state: {
      changed: [],
      database: {
        product: [
          { id: '190', status: 'archived', version: 2 },
          { id: '191', status: 'archived', version: 2 },
        ],
      },
      ledgerEntryCount: 2,
    },
  };
  public static readonly PROCESS_RESTOCKED_MEANWHILE = {
    state: {
      changed: ['table product_stock'],
      database: { product: [{ status: 'active', version: 1 }], ledger_entry: [] },
      failedCount: 0,
    },
  };
  public static readonly PROCESS_ARCHIVED_MEANWHILE = {
    state: {
      changed: ['table product'],
      database: { product: [{ status: 'archived', version: 2 }], ledger_entry: [] },
      failedCount: 0,
    },
  };
  public static readonly PROCESS_FAILED_THEN_ARCHIVED = {
    state: {
      changed: ['table ledger_entry', 'table product'],
      failed: {
        database: { product: [{ status: 'active', version: 1 }], ledger_entry: [] },
        failedCount: 0,
      },
      archived: {
        database: {
          product: [{ status: 'archived', version: 2 }],
          ledger_entry: [
            {
              operation_key: 'product-archived:194:2',
              action: 'product-archived',
              actor_type: 'system',
              actor_id: null,
            },
          ],
        },
        failedCount: 0,
      },
      warnings: [
        {
          message: 'Sold-out archive failed, the next tick retries',
          error: "Table 'acme_db.product_stock' doesn't exist",
        },
      ],
    },
  };
}
