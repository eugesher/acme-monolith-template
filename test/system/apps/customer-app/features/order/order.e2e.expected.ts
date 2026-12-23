import { HttpStatus } from '@nestjs/common';

export class OrderE2EExpected {
  public static readonly PLACE_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        createdAt: expect.any(String),
        orderProducts: [
          {
            id: expect.stringMatching(/^\d+$/),
            product: { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
          },
          {
            id: expect.stringMatching(/^\d+$/),
            product: { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
          },
          {
            id: expect.stringMatching(/^\d+$/),
            product: { id: '103', sku: 'SKU-0004', name: 'Product to archive' },
          },
        ],
      },
    },
    state: {
      changed: [
        'cache acme:catalog:v2:page:1:limit:20',
        'table idempotency_key',
        'table ledger_entry',
        'table order',
        'table order_product',
        'table product',
        'table product_stock',
      ],
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: expect.stringMatching(/^order-placed:\d+$/),
            subject_type: 'order',
            subject_id: expect.stringMatching(/^\d+$/),
            action: 'order-placed',
            actor_type: 'customer',
            actor_id: '101',
            payload: {
              customerId: '101',
              orderProducts: [
                { id: expect.stringMatching(/^\d+$/), product: { id: '103' } },
                { id: expect.stringMatching(/^\d+$/), product: { id: '103' } },
                { id: expect.stringMatching(/^\d+$/), product: { id: '103' } },
              ],
            },
            correlation_id: 'e2e00000-0000-4000-8000-000000000024',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: 'product-archived:103:2',
            subject_type: 'product',
            subject_id: '103',
            action: 'product-archived',
            actor_type: 'customer',
            actor_id: '101',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000024',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
        ],
        product: [
          {
            id: '103',
            sku: 'SKU-0004',
            name: 'Product to archive',
            status: 'archived',
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
          },
        ],
      },
      cache: { keys: [] },
    },
  };
  public static readonly PLACE_LEAVES_STOCK = {
    response: { status: 201 },
    state: {
      changed: [
        'table idempotency_key',
        'table ledger_entry',
        'table order',
        'table order_product',
        'table product_stock',
      ],
      database: {
        ledger_entry: [{ action: 'order-placed', actor_type: 'customer', actor_id: '101' }],
        product: [{ status: 'active', version: 1 }],
      },
    },
  };
}
