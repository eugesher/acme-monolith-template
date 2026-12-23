import { HttpStatus } from '@nestjs/common';

export class AuthE2EExpected {
  public static readonly REGISTER_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: { id: expect.stringMatching(/^\d+$/), email: 'eve@example.com' },
    },
    state: {
      changed: ['table customer', 'table ledger_entry'],
      database: {
        ledger_entry: [
          {
            id: expect.stringMatching(/^\d+$/),
            operation_key: expect.stringMatching(/^customer-registered:\d+$/),
            subject_type: 'customer',
            subject_id: expect.stringMatching(/^\d+$/),
            action: 'customer-registered',
            actor_type: 'customer',
            actor_id: expect.stringMatching(/^\d+$/),
            payload: {},
            correlation_id: 'e2e00000-0000-4000-8000-000000000023',
            occurred_at: expect.any(Date),
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
}
