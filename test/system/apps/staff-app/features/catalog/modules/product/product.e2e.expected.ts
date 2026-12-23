import { HttpStatus } from '@nestjs/common';

export class ProductE2EExpected {
  public static readonly CREATE_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        sku: 'SYS-0001',
        name: 'Created product',
        status: 'draft',
        version: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table ledger_entry', 'table product'],
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: expect.stringMatching(/^product-created:\d+$/),
            subject_type: 'product',
            subject_id: expect.stringMatching(/^\d+$/),
            action: 'product-created',
            actor_type: 'staff-user',
            actor_id: '2',
            payload: { sku: 'SYS-0001', name: 'Created product' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000020',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly ARCHIVE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '103',
        sku: 'SKU-0004',
        name: 'Product to archive',
        status: 'archived',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table ledger_entry', 'table product'],
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: 'product-archived:103:2',
            subject_type: 'product',
            subject_id: '103',
            action: 'product-archived',
            actor_type: 'staff-user',
            actor_id: '2',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000021',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly PUBLISH_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '101',
        sku: 'SKU-0002',
        name: 'Seeded draft product',
        status: 'active',
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table ledger_entry', 'table product'],
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: 'product-published:101:2',
            subject_type: 'product',
            subject_id: '101',
            action: 'product-published',
            actor_type: 'staff-user',
            actor_id: '2',
            payload: { sku: 'SKU-0002', previousStatus: 'draft' },
            correlation_id: 'e2e00000-0000-4000-8000-000000000022',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly WHOLE_LIFE = {
    responses: [201, 409, 200, 200, 200, 200, 200],
    state: {
      changed: [
        'table idempotency_key',
        'table ledger_entry',
        'table product',
        'table product_stock',
      ],
      database: {
        product: [{ status: 'active', version: 4 }],
        ledger_entry: [
          {
            key: 'product-archived:id:3',
            action: 'product-archived',
            payload: { sku: 'SYS-0002', previousStatus: 'active' },
          },
          {
            key: 'product-created:id',
            action: 'product-created',
            payload: { sku: 'SYS-0002', name: 'Product of a whole life' },
          },
          {
            key: 'product-published:id:2',
            action: 'product-published',
            payload: { sku: 'SYS-0002', previousStatus: 'draft' },
          },
          {
            key: 'product-published:id:4',
            action: 'product-published',
            payload: { sku: 'SYS-0002', previousStatus: 'archived' },
          },
          {
            key: null,
            action: 'product-restocked',
            payload: { sku: 'SYS-0002', quantity: 5 },
          },
        ],
      },
    },
  };
}
