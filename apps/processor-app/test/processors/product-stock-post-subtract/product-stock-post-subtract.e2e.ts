import { LedgerActorTypeEnum } from '@acme-libs/kernel';

import { ProductStockPostSubtractE2EExpected } from './product-stock-post-subtract.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class ProductStockPostSubtractE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductStockPostSubtractE2E {
    return new ProductStockPostSubtractE2E(ctx);
  }

  public process(): void {
    describe('queue product-stock-post-subtract', () => {
      it('should archive a published product without stock and record the archive in the ledger under the correlation id', async () => {
        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          productIds: ['106'],
          actorType: LedgerActorTypeEnum.CUSTOMER,
          actorId: '101',
          correlationId: 'e2e00000-0000-4000-8000-000000000004',
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id = 106',
        );
        const ledgerEntryData = await this.ctx.dataSource.query(
          'SELECT operation_key, action, actor_type, actor_id, payload, correlation_id FROM ledger_entry WHERE subject_id = ? ORDER BY id',
          ['106'],
        );

        expect({
          state: { database: { product: productData, ledger_entry: ledgerEntryData } },
        }).toEqual(ProductStockPostSubtractE2EExpected.PROCESS_SOLD_OUT_PRODUCT);
      });

      it('should leave a published product with stock and a draft without stock as they are', async () => {
        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          productIds: ['100', '102'],
          actorType: LedgerActorTypeEnum.CUSTOMER,
          actorId: '101',
          correlationId: 'e2e00000-0000-4000-8000-000000000005',
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id IN (100, 102) ORDER BY id',
        );
        const ledgerEntryData = await this.ctx.dataSource.query(
          'SELECT operation_key FROM ledger_entry WHERE correlation_id = ?',
          ['e2e00000-0000-4000-8000-000000000005'],
        );

        expect({
          state: { database: { product: productData, ledger_entry: ledgerEntryData } },
        }).toEqual(ProductStockPostSubtractE2EExpected.PROCESS_PRODUCTS_KEPT);
      });

      it('should complete without a write when every product keeps stock, as after most orders', async () => {
        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          productIds: ['100'],
          actorType: LedgerActorTypeEnum.CUSTOMER,
          actorId: '101',
          correlationId: 'e2e00000-0000-4000-8000-000000000027',
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id = 100',
        );
        const ledgerEntryData = await this.ctx.dataSource.query(
          'SELECT operation_key FROM ledger_entry WHERE correlation_id = ?',
          ['e2e00000-0000-4000-8000-000000000027'],
        );
        const productStockPostSubtractQueueFailedCount =
          await this.ctx.productStockPostSubtractQueue.getFailedCount();

        expect({
          state: {
            database: { product: productData, ledger_entry: ledgerEntryData },
            productStockPostSubtractQueueFailedCount,
          },
        }).toEqual(ProductStockPostSubtractE2EExpected.PROCESS_STOCK_KEPT);
      });
    });
  }
}
