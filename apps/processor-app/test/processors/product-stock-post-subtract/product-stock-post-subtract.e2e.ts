import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import { E2EFaultHelper } from '@acme-libs/testing';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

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
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');
        const arrangedState = await this.ctx.readState();

        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          productIds: ['106'],
          actorType: LedgerActorTypeEnum.CUSTOMER,
          actorId: '101',
          correlationId: 'e2e00000-0000-4000-8000-000000000004',
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({
          database: ['ledger_entry', 'product'],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
      });

      it('should leave a published product with stock and a draft without stock as they are', async () => {
        const arrangedState = await this.ctx.readState();

        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          productIds: ['100', '102'],
          actorType: LedgerActorTypeEnum.CUSTOMER,
          actorId: '101',
          correlationId: 'e2e00000-0000-4000-8000-000000000005',
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({});
      });

      it('should complete without a write when every product keeps stock, as after most orders', async () => {
        const arrangedState = await this.ctx.readState();

        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          productIds: ['100'],
          actorType: LedgerActorTypeEnum.CUSTOMER,
          actorId: '101',
          correlationId: 'e2e00000-0000-4000-8000-000000000027',
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({});
      });

      it('should leave a product restocked between the search and the lock as it is', async () => {
        await this.withSoldOutProduct(async () => {
          const arrangedState = await this.ctx.readState();

          await this.beforeLock(
            'INSERT INTO product_stock (product_id, quantity) VALUES (194, 5)',
            () => this.runJob(),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOfProduct();

          expect({ state }).toEqual(
            ProductStockPostSubtractE2EExpected.PROCESS_RESTOCKED_MEANWHILE,
          );
          expect(changed).toEqual({ database: ['product_stock'] });
        });
      });

      it('should record nothing for a product another caller archived between the search and the lock', async () => {
        await this.withSoldOutProduct(async () => {
          const arrangedState = await this.ctx.readState();

          await this.beforeLock(
            "UPDATE product SET status = 'archived', version = 2 WHERE id = 194",
            () => this.runJob(),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOfProduct();

          expect({ state }).toEqual(ProductStockPostSubtractE2EExpected.PROCESS_ARCHIVED_MEANWHILE);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should archive on the next attempt after an attempt that failed', async () => {
        await this.withSoldOutProduct(async () => {
          const arrangedState = await this.ctx.readState();

          const failedState = await E2EFaultHelper.withoutTable(
            this.ctx.dataSource,
            'product_stock',
            async () => {
              const job = await this.ctx.productStockPostSubtractQueue.add(
                'product-stock-post-subtract',
                this.payload(),
                { attempts: 2, backoff: { type: 'fixed', delay: 1000 } },
              );

              await this.ctx.waitFor('the first attempt to fail', () => job.isDelayed());

              return await this.stateOfProduct();
            },
          );

          await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
          await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

          const changed = await this.ctx.changedSince(arrangedState);
          const archivedState = await this.stateOfProduct();

          expect({
            state: {
              failed: failedState,
              archived: archivedState,
              warnings: this.ctx.extractWarnings(),
            },
          }).toEqual(ProductStockPostSubtractE2EExpected.PROCESS_FAILED_THEN_ARCHIVED);
          expect(changed).toEqual({ database: ['ledger_entry', 'product'] });
        });
      });

      it('should keep a check that fails its last attempt among the failed jobs and roll the archive back', async () => {
        await this.withSoldOutProduct(async () => {
          const arrangedState = await this.ctx.readState();

          const job = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^UPDATE `product`/,
              action: () => Promise.reject(new Error('The write is refused')),
            },
            async () => {
              const addedJob = await this.ctx.productStockPostSubtractQueue.add(
                'product-stock-post-subtract',
                this.payload(),
                { attempts: 1 },
              );

              await this.ctx.waitFor('the check to fail', () => addedJob.isFailed());

              return addedJob;
            },
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const failedJob = await this.ctx.productStockPostSubtractQueue.getJob(job.id ?? '');
          const state = await this.stateOfProduct();

          await job.remove();

          expect({
            state,
            job: { failedReason: failedJob?.failedReason },
          }).toEqual(ProductStockPostSubtractE2EExpected.PROCESS_FAILED_LAST_ATTEMPT);
          expect(changed).toEqual({ queues: ['product-stock-post-subtract'] });
        });
      });

      it('should complete for a check without products', async () => {
        const arrangedState = await this.ctx.readState();

        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          ...this.payload(),
          productIds: [],
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const failedCount = await this.ctx.productStockPostSubtractQueue.getFailedCount();

        expect({ state: { failedCount } }).toEqual(
          ProductStockPostSubtractE2EExpected.PROCESS_WITHOUT_PRODUCTS,
        );
        expect(changed).toEqual({});
      });

      it('should complete for products that do not exist', async () => {
        const arrangedState = await this.ctx.readState();

        await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', {
          ...this.payload(),
          productIds: ['999'],
        });
        await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const failedCount = await this.ctx.productStockPostSubtractQueue.getFailedCount();

        expect({ state: { failedCount } }).toEqual(
          ProductStockPostSubtractE2EExpected.PROCESS_UNKNOWN_PRODUCTS,
        );
        expect(changed).toEqual({});
      });
    });
  }

  private async withSoldOutProduct<T>(work: () => Promise<T>): Promise<T> {
    await this.ctx.dataSource.query(
      "INSERT INTO product (id, sku, name, status, version) VALUES (194, 'E2E-FAULT', 'Sold out under a fault', 'active', 1)",
    );
    await this.ctx.dataSource.query(
      'INSERT INTO product_stock (product_id, quantity) VALUES (194, 2), (194, -2)',
    );

    try {
      return await work();
    } finally {
      await this.ctx.dataSource.query('DELETE FROM ledger_entry WHERE subject_id = 194');
      await this.ctx.dataSource.query('DELETE FROM product_stock WHERE product_id = 194');
      await this.ctx.dataSource.query('DELETE FROM product WHERE id = 194');
    }
  }

  private async beforeLock<T>(sql: string, work: () => Promise<T>): Promise<T> {
    let isDone = false;

    return await E2EFaultHelper.beforeStatement(
      {
        dataSource: this.ctx.dataSource,
        pattern: /^SELECT .* FROM `product` .* FOR UPDATE/,
        action: async () => {
          if (!isDone) {
            isDone = true;
            await this.ctx.dataSource.query(sql);
          }
        },
      },
      work,
    );
  }

  private async runJob(): Promise<void> {
    await this.ctx.productStockPostSubtractQueue.add('product-stock-post-subtract', this.payload());
    await this.ctx.waitForQueue(this.ctx.productStockPostSubtractQueue);
    await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);
  }

  private async stateOfProduct(): Promise<object> {
    const productData = await this.ctx.dataSource.query(
      'SELECT status, version FROM product WHERE id = 194',
    );
    const ledgerEntryData = await this.ctx.dataSource.query(
      'SELECT operation_key, action, actor_type, actor_id FROM ledger_entry WHERE subject_id = 194 ORDER BY id',
    );
    const failedCount = await this.ctx.productStockPostSubtractQueue.getFailedCount();

    return { database: { product: productData, ledger_entry: ledgerEntryData }, failedCount };
  }

  private payload(): IProductStockPostSubtractQueuePayload {
    return {
      productIds: ['194'],
      actorType: LedgerActorTypeEnum.CUSTOMER,
      actorId: '101',
      correlationId: 'e2e00000-0000-4000-8000-000000000031',
    };
  }
}
