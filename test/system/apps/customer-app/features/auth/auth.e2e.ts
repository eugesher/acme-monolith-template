import request from 'supertest';

import { AuthE2EExpected } from './auth.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class AuthE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): AuthE2E {
    return new AuthE2E(ctx);
  }

  public register(): void {
    describe('POST /api/auth/register', () => {
      it('should create a customer and append the ledger entry of the registration', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/auth/register')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000023')
          .send({ email: 'Eve@Example.com', password: 'eve-password-please-change' });

        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT * FROM ledger_entry WHERE correlation_id = ?', [
              'e2e00000-0000-4000-8000-000000000023',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { ledger_entry: ledgerEntryData } },
        }).toEqual(AuthE2EExpected.REGISTER_SUCCESS);
        expect(changed).toEqual({ database: ['customer', 'ledger_entry'] });
        expect(ledgerEntryData[0].subject_id).toEqual(response.body.id);
        expect(ledgerEntryData[0].actor_id).toEqual(response.body.id);
        expect(ledgerEntryData[0].operation_key).toEqual(`customer-registered:${response.body.id}`);
      });
    });
  }
}
