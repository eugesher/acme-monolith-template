import { HttpStatus } from '@nestjs/common';

export class ProductStockE2EExpected {
  public static readonly ADD_SUCCESS = {
    response: { status: HttpStatus.OK, body: { productId: '106', onHand: 5 } },
    state: {
      changed: ['table idempotency_key', 'table ledger_entry', 'table product_stock'],
      database: {
        product_stock: [{ id: expect.stringMatching(/^\d+$/), product_id: '106', quantity: 5 }],
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: expect.stringMatching(/^product-restocked:\d+$/),
            subject_type: 'product',
            subject_id: '106',
            action: 'product-restocked',
            actor_type: 'staff-user',
            actor_id: '2',
            payload: { sku: 'SKU-0007', quantity: 5 },
            correlation_id: 'e2e00000-0000-4000-8000-000000000019',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
}
