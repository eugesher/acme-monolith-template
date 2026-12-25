import request from 'supertest';

import { ProductE2EExpected } from './product.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class ProductE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): ProductE2E {
    return new ProductE2E(ctx);
  }

  public create(): void {
    describe('POST /api/catalog/products', () => {
      it('should create a draft and append its ledger entry under the correlation id', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000020')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ sku: 'SYS-0001', name: 'Created product' });

        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT * FROM ledger_entry WHERE correlation_id = ?', [
              'e2e00000-0000-4000-8000-000000000020',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { ledger_entry: ledgerEntryData } },
        }).toEqual(ProductE2EExpected.CREATE_SUCCESS);
        expect(changed).toEqual({ database: ['ledger_entry', 'product'] });
        expect(ledgerEntryData[0].subject_id).toEqual(response.body.id);
        expect(ledgerEntryData[0].operation_key).toEqual(`product-created:${response.body.id}`);
      });
    });
  }

  public archive(): void {
    describe('POST /api/catalog/products/:productId/archive', () => {
      it('should append the ledger entry of the archive under the correlation id', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/103/archive')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000021')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT * FROM ledger_entry WHERE correlation_id = ?', [
              'e2e00000-0000-4000-8000-000000000021',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { ledger_entry: ledgerEntryData } },
        }).toEqual(ProductE2EExpected.ARCHIVE_SUCCESS);
        expect(changed).toEqual({ database: ['ledger_entry', 'product'] });
      });
    });
  }

  public publish(): void {
    describe('POST /api/catalog/products/:productId/publish', () => {
      it('should append the ledger entry of the publication under the correlation id', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/catalog/products/101/publish')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000022')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const ledgerEntryData = await this.ctx.pollUntil<Record<string, unknown>[]>(
          () =>
            this.ctx.dataSource.query('SELECT * FROM ledger_entry WHERE correlation_id = ?', [
              'e2e00000-0000-4000-8000-000000000022',
            ]),
          (rows) => rows.length >= 1,
        );
        const changed = await this.ctx.changedOnceProcessed(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { ledger_entry: ledgerEntryData } },
        }).toEqual(ProductE2EExpected.PUBLISH_SUCCESS);
        expect(changed).toEqual({ database: ['ledger_entry', 'product'] });
      });
    });
  }
}
