import { HttpStatus } from '@nestjs/common';

export class LedgerE2EExpected {
  public static readonly GET_MANY_BY_SUBJECT = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: '400',
            operationKey: 'product-created:100',
            subjectType: 'product',
            subjectId: '100',
            action: 'product-created',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0001', name: 'Seeded reference product' },
            correlationId: '5eed0000-0000-4000-8000-000000000001',
            occurredAt: '2026-01-01T00:00:00.000Z',
            recordedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
  };
  public static readonly GET_MANY_BY_CORRELATION_ID = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: '490',
            operationKey: 'e2e-ledger:1',
            subjectType: 'product',
            subjectId: '101',
            action: 'product-created',
            actorType: null,
            actorId: null,
            payload: {},
            correlationId: 'e2e00000-0000-4000-8000-000000000026',
            occurredAt: '2026-01-07T08:00:00.000Z',
            recordedAt: '2026-01-07T08:00:00.000Z',
          },
        ],
      },
    },
  };
  public static readonly GET_MANY_SECOND_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: { page: 2, limit: 1, count: 1, pageCount: 2, total: 2, ids: ['400'] },
    },
  };
}
