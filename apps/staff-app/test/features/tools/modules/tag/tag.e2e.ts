import request from 'supertest';

import { TagE2EExpected } from './tag.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class TagE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): TagE2E {
    return new TagE2E(ctx);
  }

  public getMany(): void {
    describe('GET /api/tools/tags', () => {
      it('should list the tags by name', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/tags')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.GET_MANY_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer the page window it was asked for', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/tags')
          .query({ page: 2, limit: 2 })
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.GET_MANY_PAGE);
        expect(changed).toEqual({});
      });
    });
  }

  public getOne(): void {
    describe('GET /api/tools/tags/:tagId', () => {
      it('should read the tag', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/tags/301')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.GET_ONE_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer an unknown tag with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/tags/999')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.GET_ONE_UNKNOWN_TAG);
        expect(changed).toEqual({});
      });
    });
  }

  public create(): void {
    describe('POST /api/tools/tags', () => {
      it('should create a tag with the trimmed name', async () => {
        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/tools/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name: '  heavy  ' });

          const changed = await this.ctx.changedSince(arrangedState);
          const tagData = await this.ctx.dataSource.query('SELECT * FROM tag WHERE name = ?', [
            'heavy',
          ]);

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { tag: tagData } },
          }).toEqual(TagE2EExpected.CREATE_SUCCESS);
          expect(changed).toEqual({ database: ['tag'] });
          expect(tagData[0].id).toEqual(response.body.id);
        } finally {
          await this.ctx.dataSource.query("DELETE FROM tag WHERE name = 'heavy'");
        }
      });

      it('should refuse a name that differs from a taken one only in case with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'Fragile' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.CREATE_NAME_TAKEN);
        expect(changed).toEqual({});
      });
    });
  }

  public update(): void {
    describe('PATCH /api/tools/tags/:tagId', () => {
      beforeEach(async () => {
        await this.ctx.dataSource.query(
          "INSERT INTO tag (id, name, created_at, updated_at) VALUES (390, 'seasonal', '2026-01-01 00:00:00', '2026-01-01 00:00:00')",
        );
      });

      afterEach(async () => {
        await this.ctx.dataSource.query('DELETE FROM tag WHERE id = 390');
      });

      it('should update the tag', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/390')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'winter' });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagData = await this.ctx.dataSource.query('SELECT * FROM tag WHERE id = 390');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag: tagData } },
        }).toEqual(TagE2EExpected.UPDATE_SUCCESS);
        expect(changed).toEqual({ database: ['tag'] });
      });

      it('should not date an update before a creation in the same second', async () => {
        await this.ctx.dataSource.query(
          'UPDATE tag SET created_at = CURRENT_TIMESTAMP(3) WHERE id = 390',
        );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/390')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'winter' });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagData = await this.ctx.dataSource.query(
          "SELECT IF(updated_at >= created_at, 'after the creation', 'before the creation') AS updated FROM tag WHERE id = 390",
        );

        expect({
          response: { status: response.status },
          state: { database: { tag: tagData } },
        }).toEqual(TagE2EExpected.UPDATE_IN_THE_SECOND_OF_THE_CREATION);
        expect(changed).toEqual({ database: ['tag'] });
      });

      it('should refuse the name of another tag with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/390')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'vip' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.UPDATE_NAME_TAKEN);
        expect(changed).toEqual({});
      });

      it('should answer an unknown tag with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'winter' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.UPDATE_UNKNOWN_TAG);
        expect(changed).toEqual({});
      });
    });
  }

  public delete(): void {
    describe('DELETE /api/tools/tags/:tagId', () => {
      it('should delete the tag and unlink it from every subject', async () => {
        try {
          await this.ctx.dataSource.query(
            "INSERT INTO tag (id, name, created_at, updated_at) VALUES (391, 'clearance', '2026-01-01 00:00:00', '2026-01-01 00:00:00')",
          );
          await this.ctx.dataSource.query(
            "INSERT INTO tag_subject (tag_id, subject_type, subject_id, created_at) VALUES (391, 'product', 102, '2026-01-01 00:00:00'), (391, 'order', 601, '2026-01-01 00:00:00')",
          );
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .delete('/api/tools/tags/391')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const tagData = await this.ctx.dataSource.query('SELECT * FROM tag WHERE id = 391');
          const tagSubjectData = await this.ctx.dataSource.query(
            'SELECT * FROM tag_subject WHERE tag_id = 391',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { tag: tagData, tag_subject: tagSubjectData } },
          }).toEqual(TagE2EExpected.DELETE_SUCCESS);
          expect(changed).toEqual({ database: ['tag', 'tag_subject'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM tag_subject WHERE tag_id = 391');
          await this.ctx.dataSource.query('DELETE FROM tag WHERE id = 391');
        }
      });

      it('should answer the second of two simultaneous deletions with 404', async () => {
        try {
          await this.ctx.dataSource.query("INSERT INTO tag (id, name) VALUES (392, 'raced')");
          const deleteTag = () =>
            request(this.ctx.app.getHttpServer())
              .delete('/api/tools/tags/392')
              .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([deleteTag(), deleteTag()]);

          const changed = await this.ctx.changedSince(arrangedState);
          const tagData = await this.ctx.dataSource.query('SELECT id FROM tag WHERE id = 392');

          expect({
            responses: responses
              .toSorted((left, right) => left.status - right.status)
              .map(({ status, body }) => ({ status, body })),
            state: { database: { tag: tagData } },
          }).toEqual(TagE2EExpected.DELETE_RACE);
          expect(changed).toEqual({ database: ['tag'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM tag WHERE id = 392');
        }
      });

      it('should answer an unknown tag with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/tags/999')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.DELETE_UNKNOWN_TAG);
        expect(changed).toEqual({});
      });
    });
  }
}
