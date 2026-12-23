import request from 'supertest';

import { ProductStockE2EExpected } from './product-stock.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class ProductStockE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductStockE2E {
    return new ProductStockE2E(ctx);
  }

  public add(): void {
    describe('POST /api/warehouse/product-stocks/:productId/add', () => {
      it('should add the units and append the ledger entry of the stock row', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM product_stock',
        );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/warehouse/product-stocks/106/add')
          .set('Idempotency-Key', 'system-restock-key')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000019')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ quantity: 5 });

        const productStockData = await this.ctx.dataSource.query(
          'SELECT id, product_id, quantity FROM product_stock WHERE id > ?',
          [lastId],
        );
        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT * FROM ledger_entry WHERE correlation_id = ?', [
              'e2e00000-0000-4000-8000-000000000019',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
          state: {
            database: { product_stock: productStockData, ledger_entry: ledgerEntryData },
          },
        }).toEqual(ProductStockE2EExpected.ADD_SUCCESS);
        expect(changed).toEqual({ database: ['idempotency_key', 'ledger_entry', 'product_stock'] });
        expect(ledgerEntryData[0].operation_key).toEqual(
          `product-restocked:${productStockData[0].id}`,
        );
      });
    });
  }
}
