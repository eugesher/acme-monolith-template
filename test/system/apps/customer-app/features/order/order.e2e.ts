import request from 'supertest';

import { OrderE2EExpected } from './order.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class OrderE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): OrderE2E {
    return new OrderE2E(ctx);
  }

  public place(): void {
    describe('POST /api/orders', () => {
      it('should place the order, append its ledger entry and archive the sold-out product with its own entry under the correlation id', async () => {
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'system-order-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000024')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['103', '103', '103'] });

        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query(
              'SELECT * FROM ledger_entry WHERE correlation_id = ? ORDER BY action',
              ['e2e00000-0000-4000-8000-000000000024'],
            ),
          (rows) => rows.length >= 2,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);
        const productData = await this.ctx.dataSource.query('SELECT * FROM product WHERE id = 103');
        const catalogCacheKeys = await this.ctx.redis.keys('acme:catalog:*');

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { ledger_entry: ledgerEntryData, product: productData },
            cache: { keys: catalogCacheKeys },
          },
        }).toEqual(OrderE2EExpected.PLACE_SUCCESS);
        expect(changed).toEqual({
          database: [
            'idempotency_key',
            'ledger_entry',
            'order',
            'order_product',
            'product',
            'product_stock',
          ],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
        expect(ledgerEntryData[0].subject_id).toEqual(response.body.id);
        expect(ledgerEntryData[0].operation_key).toEqual(`order-placed:${response.body.id}`);
        expect(ledgerEntryData[0].payload).toHaveProperty(
          'orderProducts.0.id',
          response.body.orderProducts[0].id,
        );
        expect(ledgerEntryData[0].payload).toHaveProperty(
          'orderProducts.1.id',
          response.body.orderProducts[1].id,
        );
        expect(ledgerEntryData[0].payload).toHaveProperty(
          'orderProducts.2.id',
          response.body.orderProducts[2].id,
        );
      });

      it('should append the entry of an order that leaves units in stock and keep its product active', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/orders')
          .set('Idempotency-Key', 'system-order-left-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000033')
          .auth(this.ctx.accessTokenAnn, { type: 'bearer' })
          .send({ productIds: ['100'] });

        await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT id FROM ledger_entry WHERE correlation_id = ?', [
              'e2e00000-0000-4000-8000-000000000033',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);
        const ledgerEntryData = await this.ctx.dataSource.query(
          'SELECT action, actor_type, actor_id FROM ledger_entry WHERE correlation_id = ?',
          ['e2e00000-0000-4000-8000-000000000033'],
        );
        const productData = await this.ctx.dataSource.query(
          'SELECT status, version FROM product WHERE id = 100',
        );

        expect({
          response: { status: response.status },
          state: { database: { ledger_entry: ledgerEntryData, product: productData } },
        }).toEqual(OrderE2EExpected.PLACE_LEAVES_STOCK);
        expect(changed).toEqual({
          database: ['idempotency_key', 'ledger_entry', 'order', 'order_product', 'product_stock'],
        });
      });
    });
  }
}
