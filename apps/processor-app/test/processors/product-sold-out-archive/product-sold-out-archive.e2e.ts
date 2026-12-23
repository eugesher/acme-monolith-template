import { E2EFaultHelper } from '@acme-libs/testing';

import { ProductSoldOutArchiveE2EExpected } from './product-sold-out-archive.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class ProductSoldOutArchiveE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductSoldOutArchiveE2E {
    return new ProductSoldOutArchiveE2E(ctx);
  }

  public onApplicationBootstrap(): void {
    describe('start of the app', () => {
      it('should register one job scheduler of the sold-out archive every five minutes', () => {
        const { productSoldOutArchiveQueueJobSchedulers } = this.ctx;

        expect({
          state: {
            productSoldOutArchiveQueueJobSchedulers: productSoldOutArchiveQueueJobSchedulers.map(
              ({ key, pattern }) => ({ key, pattern }),
            ),
          },
        }).toEqual(ProductSoldOutArchiveE2EExpected.ON_APPLICATION_BOOTSTRAP_ARCHIVE_SCHEDULER);
      });
    });
  }

  public process(): void {
    describe('queue product-sold-out-archive', () => {
      it('should archive the published products without stock, record the system as the actor and leave the others as they are', async () => {
        await this.ctx.dataSource.query(
          `INSERT INTO product (id, sku, name, status, version)
           VALUES (190, 'E2E-SOLD-OUT', 'Sold out without an order job', 'active', 1),
                  (191, 'E2E-NEVER-STOCKED', 'Published before the first restock', 'active', 1),
                  (192, 'E2E-IN-STOCK', 'Published and in stock', 'active', 1),
                  (193, 'E2E-DRAFT', 'Draft without stock', 'draft', 1)`,
        );
        await this.ctx.dataSource.query(
          'INSERT INTO product_stock (product_id, quantity) VALUES (190, 2), (190, -2), (192, 3), (192, -2)',
        );
        await this.ctx.redis.set('acme:catalog:v2:page:1:limit:20', '{}');

        const arrangedState = await this.ctx.readState();

        await this.ctx.productSoldOutArchiveQueue.add('product-sold-out-archive', {});
        await this.ctx.waitForQueue(this.ctx.productSoldOutArchiveQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id BETWEEN 190 AND 193 ORDER BY id',
        );
        const ledgerEntryData = await this.ctx.dataSource.query(
          `SELECT operation_key, action, actor_type, actor_id, payload, correlation_id
           FROM ledger_entry WHERE subject_id BETWEEN 190 AND 193 ORDER BY subject_id`,
        );

        expect({
          state: { database: { product: productData, ledger_entry: ledgerEntryData } },
        }).toEqual(ProductSoldOutArchiveE2EExpected.PROCESS_SOLD_OUT_PRODUCTS);
        expect(changed).toEqual({
          database: ['ledger_entry', 'product'],
          cache: ['acme:catalog:v2:page:1:limit:20'],
        });
      });

      it('should write nothing on the next run', async () => {
        const arrangedState = await this.ctx.readState();

        await this.ctx.productSoldOutArchiveQueue.add('product-sold-out-archive', {});
        await this.ctx.waitForQueue(this.ctx.productSoldOutArchiveQueue);
        await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);

        const changed = await this.ctx.changedSince(arrangedState);
        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id IN (190, 191) ORDER BY id',
        );
        const [{ ledgerEntryCount }] = await this.ctx.dataSource.query(
          'SELECT COUNT(*) AS ledgerEntryCount FROM ledger_entry WHERE subject_id IN (190, 191)',
        );

        expect({
          state: {
            database: { product: productData },
            ledgerEntryCount: Number(ledgerEntryCount),
          },
        }).toEqual(ProductSoldOutArchiveE2EExpected.PROCESS_NEXT_RUN);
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

          expect({ state }).toEqual(ProductSoldOutArchiveE2EExpected.PROCESS_RESTOCKED_MEANWHILE);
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

          expect({ state }).toEqual(ProductSoldOutArchiveE2EExpected.PROCESS_ARCHIVED_MEANWHILE);
          expect(changed).toEqual({ database: ['product'] });
        });
      });

      it('should complete a run that fails and archive on the next one', async () => {
        await this.withSoldOutProduct(async () => {
          const arrangedState = await this.ctx.readState();

          const failedState = await E2EFaultHelper.withoutTable(
            this.ctx.dataSource,
            'product_stock',
            async () => {
              await this.runJob();

              return await this.stateOfProduct();
            },
          );

          await this.runJob();

          const changed = await this.ctx.changedSince(arrangedState);
          const archivedState = await this.stateOfProduct();

          expect({
            state: {
              failed: failedState,
              archived: archivedState,
              warnings: this.ctx.extractWarnings(),
            },
          }).toEqual(ProductSoldOutArchiveE2EExpected.PROCESS_FAILED_THEN_ARCHIVED);
          expect(changed).toEqual({ database: ['ledger_entry', 'product'] });
        });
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
    await this.ctx.productSoldOutArchiveQueue.add('product-sold-out-archive', {});
    await this.ctx.waitForQueue(this.ctx.productSoldOutArchiveQueue);
    await this.ctx.waitForQueue(this.ctx.ledgerAppendQueue);
  }

  private async stateOfProduct(): Promise<object> {
    const productData = await this.ctx.dataSource.query(
      'SELECT status, version FROM product WHERE id = 194',
    );
    const ledgerEntryData = await this.ctx.dataSource.query(
      'SELECT operation_key, action, actor_type, actor_id FROM ledger_entry WHERE subject_id = 194 ORDER BY id',
    );
    const failedCount = await this.ctx.productSoldOutArchiveQueue.getFailedCount();

    return { database: { product: productData, ledger_entry: ledgerEntryData }, failedCount };
  }
}
