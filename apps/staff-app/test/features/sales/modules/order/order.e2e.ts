import request from 'supertest';

import { OrderE2EExpected } from './order.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class OrderE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): OrderE2E {
    return new OrderE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/sales/orders', () => {
      it('should list the orders of every customer, newest first', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer the page window it was asked for', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders')
          .query({ page: 2, limit: 1 })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_MANY_PAGE);
        expect(changed).toEqual({});
      });

      it('should list only the orders that carry the tag', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders')
          .query({ tagId: '302' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_MANY_BY_TAG);
        expect(changed).toEqual({});
      });

      it('should answer an empty page for a tag no order carries', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders')
          .query({ tagId: '301' })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_MANY_UNUSED_TAG);
        expect(changed).toEqual({});
      });
    });
  }

  public getOne(): void {
    describe('GET /api/sales/orders/:orderId', () => {
      it('should read the order of any customer with its products', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders/600')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_ONE_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer an unknown order with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders/999')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_ONE_UNKNOWN_ORDER);
        expect(changed).toEqual({});
      });
    });
  }

  public getTags(): void {
    describe('GET /api/sales/orders/:orderId/tags', () => {
      it('should read the tags of the order, by name', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders/600/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_TAGS_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer an empty list for an order without tags', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders/601/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_TAGS_EMPTY);
        expect(changed).toEqual({});
      });

      it('should answer an unknown order with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders/999/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.GET_TAGS_UNKNOWN_ORDER);
        expect(changed).toEqual({});
      });
    });
  }

  public replaceTags(): void {
    describe('PUT /api/sales/orders/:orderId/tags', () => {
      afterEach(async () => {
        await this.ctx.dataSource.query(
          "DELETE FROM tag_subject WHERE subject_type = 'order' AND subject_id = 601",
        );
      });

      it('should link the tags of the body and answer them by name', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/sales/orders/601/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['300', '302', '302'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagSubjectData = await this.ctx.dataSource.query(
          "SELECT tag_id, subject_type, subject_id FROM tag_subject WHERE subject_type = 'order' AND subject_id = 601 ORDER BY tag_id",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag_subject: tagSubjectData } },
        }).toEqual(OrderE2EExpected.REPLACE_TAGS_SUCCESS);
        expect(changed).toEqual({ database: ['tag_subject'] });
      });

      it('should replace the tags the order had and clear them with an empty list', async () => {
        const replaceTags = (tagIds: string[]) =>
          request(this.ctx.app.getHttpServer())
            .put('/api/sales/orders/601/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ tagIds });
        await replaceTags(['302', '300']);
        const arrangedState = await this.ctx.readState();

        const response = await replaceTags(['300']);

        const changed = await this.ctx.changedSince(arrangedState);
        const clearedResponse = await replaceTags([]);
        const tagSubjectData = await this.ctx.dataSource.query(
          "SELECT * FROM tag_subject WHERE subject_type = 'order' AND subject_id = 601",
        );

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { cleared: { status: clearedResponse.status, body: clearedResponse.body } },
            database: { tag_subject: tagSubjectData },
          },
        }).toEqual(OrderE2EExpected.REPLACE_TAGS_REPLACE_AND_CLEAR);
        expect(changed).toEqual({ database: ['tag_subject'] });
      });

      it('should refuse an unknown tag with 422 and keep the tags the order had', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/sales/orders/600/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['302', '998', '999'] });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagsResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/sales/orders/600/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: { tags: { status: tagsResponse.status, body: tagsResponse.body } },
          },
        }).toEqual(OrderE2EExpected.REPLACE_TAGS_UNKNOWN_TAG);
        expect(changed).toEqual({});
      });

      it('should answer an unknown order with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .put('/api/sales/orders/999/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ tagIds: ['302'] });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(OrderE2EExpected.REPLACE_TAGS_UNKNOWN_ORDER);
        expect(changed).toEqual({});
      });
    });
  }
}
