export class ProductStockPostSubtractE2EExpected {
  public static readonly PROCESS_SOLD_OUT_PRODUCT = {
    state: {
      database: {
        product: [{ id: '106', status: 'archived', version: 2 }],
        ledger_entry: [
          {
            operation_key: 'product-archived:106:2',
            action: 'product-archived',
            actor_type: 'customer',
            actor_id: '101',
            payload: { sku: 'SKU-0007', previousStatus: 'active' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000004',
          },
        ],
      },
    },
  };
  public static readonly PROCESS_PRODUCTS_KEPT = {
    state: {
      database: {
        product: [
          { id: '100', status: 'active', version: 1 },
          { id: '102', status: 'draft', version: 1 },
        ],
        ledger_entry: [],
      },
    },
  };
  public static readonly PROCESS_STOCK_KEPT = {
    state: {
      database: { product: [{ id: '100', status: 'active', version: 1 }], ledger_entry: [] },
      productStockPostSubtractQueueFailedCount: 0,
    },
  };
  public static readonly PROCESS_RESTOCKED_MEANWHILE = {
    state: {
      database: { product: [{ status: 'active', version: 1 }], ledger_entry: [] },
      failedCount: 0,
    },
  };
  public static readonly PROCESS_ARCHIVED_MEANWHILE = {
    state: {
      database: { product: [{ status: 'archived', version: 2 }], ledger_entry: [] },
      failedCount: 0,
    },
  };
  public static readonly PROCESS_FAILED_THEN_ARCHIVED = {
    state: {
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
              actor_type: 'customer',
              actor_id: '101',
            },
          ],
        },
        failedCount: 0,
      },
      warnings: [
        {
          message: 'Post-subtract check failed, Bull retries the job',
          error: "Table 'acme_db.product_stock' doesn't exist",
          attempt: 1,
          attempts: 2,
        },
      ],
    },
  };
  public static readonly PROCESS_FAILED_LAST_ATTEMPT = {
    state: {
      database: { product: [{ status: 'active', version: 1 }], ledger_entry: [] },
      failedCount: 1,
    },
    job: { failedReason: 'The write is refused' },
  };
  public static readonly PROCESS_WITHOUT_PRODUCTS = { state: { failedCount: 0 } };
  public static readonly PROCESS_UNKNOWN_PRODUCTS = { state: { failedCount: 0 } };
}
