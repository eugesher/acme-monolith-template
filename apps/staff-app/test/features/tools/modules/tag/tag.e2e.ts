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

      it('should name every broken rule of the query with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/tags?page=0&limit=101')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.GET_MANY_INVALID_QUERY);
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

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/tags/abc')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.GET_ONE_INVALID_ID);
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

      it('should refuse a name of spaces with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/tags')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: '   ' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.CREATE_BLANK_NAME);
        expect(changed).toEqual({});
      });

      it('should create a tag with a name of 64 characters of two code units each', async () => {
        const name = '🏷'.repeat(64);

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/tools/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name });

          const changed = await this.ctx.changedSince(arrangedState);
          const tagData = await this.ctx.dataSource.query('SELECT name FROM tag WHERE name = ?', [
            name,
          ]);

          expect({
            response: { status: response.status, body: { name: response.body.name } },
            state: { database: { tag: tagData } },
          }).toEqual(TagE2EExpected.CREATE_NAME_OF_WIDE_CHARACTERS);
          expect(changed).toEqual({ database: ['tag'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM tag WHERE name = ?', [name]);
        }
      });

      it('should let one of two simultaneous creations of one name through and refuse the other with 409', async () => {
        const createTag = () =>
          request(this.ctx.app.getHttpServer())
            .post('/api/tools/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send({ name: 'raced' });

        try {
          const arrangedState = await this.ctx.readState();

          const responses = await Promise.all([createTag(), createTag()]);

          const changed = await this.ctx.changedSince(arrangedState);
          const tagData = await this.ctx.dataSource.query(
            "SELECT name FROM tag WHERE name = 'raced'",
          );

          expect({
            responses: responses
              .toSorted((left, right) => left.status - right.status)
              .map(({ status, body }) => ({ status, code: body.code })),
            state: { database: { tag: tagData } },
          }).toEqual(TagE2EExpected.CREATE_CONCURRENT);
          expect(changed).toEqual({ database: ['tag'] });
        } finally {
          await this.ctx.dataSource.query("DELETE FROM tag WHERE name = 'raced'");
        }
      });

      it.each([
        ['a name of another type', { name: 7 }, TagE2EExpected.CREATE_OTHER_TYPE],
        ['a name too long', { name: 'n'.repeat(65) }, TagE2EExpected.CREATE_TOO_LONG],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/tools/tags')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );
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

      it('should answer the tag as it is when the name does not change', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/390')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'seasonal' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.UPDATE_SAME_NAME);
        expect(changed).toEqual({});
      });

      it('should keep the tag as is for a body without fields', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/390')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({});

        const changed = await this.ctx.changedSince(arrangedState);
        const tagData = await this.ctx.dataSource.query('SELECT * FROM tag WHERE id = 390');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { tag: tagData } },
        }).toEqual(TagE2EExpected.UPDATE_EMPTY_BODY);
        expect(changed).toEqual({});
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

      it('should rename a tag to 64 characters of two code units each', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/390')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: '🏷'.repeat(64) });

        const changed = await this.ctx.changedSince(arrangedState);
        const tagData = await this.ctx.dataSource.query('SELECT name FROM tag WHERE id = 390');

        expect({
          response: { status: response.status, body: { name: response.body.name } },
          state: { database: { tag: tagData } },
        }).toEqual(TagE2EExpected.UPDATE_NAME_OF_WIDE_CHARACTERS);
        expect(changed).toEqual({ database: ['tag'] });
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/tags/abc')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
          .send({ name: 'renamed' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.UPDATE_INVALID_ID);
        expect(changed).toEqual({});
      });

      it.each([
        ['a name of another type', { name: null }, TagE2EExpected.UPDATE_OTHER_TYPE],
        ['an empty name', { name: ' ' }, TagE2EExpected.UPDATE_EMPTY],
        ['a name too long', { name: 'n'.repeat(65) }, TagE2EExpected.UPDATE_TOO_LONG],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/tags/1')
            .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' })
            .send(body);

          const changed = await this.ctx.changedSince(arrangedState);

          expect({
            response: { status: response.status, body: response.body },
          }).toEqual(expected);
          expect(changed).toEqual({});
        },
      );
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

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/tags/abc')
          .auth(this.ctx.accessTokenAsEditor, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(TagE2EExpected.DELETE_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }
}
