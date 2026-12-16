import { ProductE2EExpected } from './product.e2e.expected';
import type { AppE2EContext } from '../../app/app.e2e-context';

export class ProductE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductE2E {
    return new ProductE2E(ctx);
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
        }).toEqual(ProductE2EExpected.ON_APPLICATION_BOOTSTRAP_ARCHIVE_SCHEDULER);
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

        await this.ctx.productSoldOutArchiveQueue.add('product-sold-out-archive', {});
        await this.ctx.waitForProductSoldOutArchiveQueue();
        await this.ctx.waitForLedgerAppendQueue();

        const productData = await this.ctx.dataSource.query(
          'SELECT id, status, version FROM product WHERE id BETWEEN 190 AND 193 ORDER BY id',
        );
        const ledgerEntryData = await this.ctx.dataSource.query(
          `SELECT operation_key, action, actor_type, actor_id, payload, correlation_id
           FROM ledger_entry WHERE subject_id BETWEEN 190 AND 193 ORDER BY subject_id`,
        );

        expect({
          state: { database: { product: productData, ledger_entry: ledgerEntryData } },
        }).toEqual(ProductE2EExpected.PROCESS_SOLD_OUT_PRODUCTS);
      });

      it('should write nothing on the next run', async () => {
        await this.ctx.productSoldOutArchiveQueue.add('product-sold-out-archive', {});
        await this.ctx.waitForProductSoldOutArchiveQueue();
        await this.ctx.waitForLedgerAppendQueue();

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
        }).toEqual(ProductE2EExpected.PROCESS_NEXT_RUN);
      });
    });
  }
}
