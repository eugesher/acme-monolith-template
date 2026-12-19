import request from 'supertest';

import { NoteE2EExpected } from './note.e2e.expected';
import type { AppE2EContext } from '../../../../app/app.e2e-context';

export class NoteE2E {
  private constructor(private readonly ctx: AppE2EContext) {}

  public static of(ctx: AppE2EContext): NoteE2E {
    return new NoteE2E(ctx);
  }

  public getList(): void {
    describe('GET /api/tools/notes', () => {
      it('should list the notes of one subject, newest first', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectType: 'product', subjectId: '100' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_LIST_BY_SUBJECT,
        );
      });

      it('should filter by resolution', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ resolved: 'true' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_LIST_RESOLVED,
        );
      });

      it('should list the notes of one subject type', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectType: 'product' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_LIST_BY_SUBJECT_TYPE,
        );
      });

      it('should refuse a subject id without its type with 400', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectId: '100' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_LIST_SUBJECT_ID_ALONE,
        );
      });

      it('should list only the notes of the caller, with no permission needed', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_LIST_OWN_NOTES,
        );
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/tools/notes/:noteId', () => {
      it('should read one note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_DETAILS_SUCCESS,
        );
      });

      it('should answer 404 for a missing note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/299')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_DETAILS_UNKNOWN_NOTE,
        );
      });

      it('should hide the note of another staff user with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_DETAILS_OF_ANOTHER_USER,
        );
      });
    });
  }

  public getRevisions(): void {
    describe('GET /api/tools/notes/:noteId/revisions', () => {
      it('should list the revisions of a note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_REVISIONS_SUCCESS,
        );
      });

      it('should answer 404 for the revisions of a missing note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/299/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_REVISIONS_UNKNOWN_NOTE,
        );
      });

      it('should hide the revisions of a note of another staff user with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202/revisions')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        expect({ response: { status: response.status, body: response.body } }).toEqual(
          NoteE2EExpected.GET_REVISIONS_OF_ANOTHER_USER,
        );
      });
    });
  }

  public create(): void {
    describe('POST /api/tools/notes', () => {
      it('should create an unresolved note on an opaque subject', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-900', body: 'Customer called.' });

        const noteData = await this.ctx.dataSource.query(
          'SELECT * FROM note WHERE id > ? ORDER BY id',
          [lastId],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_SUCCESS);
        expect(noteData[0].id).toEqual(response.body.id);
      });

      it.each([
        ['keep a given title, trimmed', '  Refund call  ', NoteE2EExpected.CREATE_TITLE_TRIMMED],
        [
          'take the start of the body as the title for a blank one',
          '   ',
          NoteE2EExpected.CREATE_TITLE_FROM_BODY,
        ],
      ])('should %s', async (_case, title, expected) => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-901', title, body: 'Refunded.' });

        const noteData = await this.ctx.dataSource.query(
          'SELECT title, body FROM note WHERE id = ?',
          [response.body.id],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(expected);
      });

      it('should refuse a title longer than 100 with 400 and write nothing', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            subjectType: 'support-ticket',
            subjectId: 'T-902',
            title: 't'.repeat(101),
            body: 'Refunded.',
          });

        const noteData = await this.ctx.dataSource.query('SELECT id FROM note WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_TITLE_TOO_LONG);
      });

      it('should refuse a blank body with 400 from validation and write nothing', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-903', body: '   ' });

        const noteData = await this.ctx.dataSource.query('SELECT id FROM note WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_BLANK_BODY);
      });
    });
  }

  public update(): void {
    describe('PATCH /api/tools/notes/:noteId', () => {
      it('should rewrite the body under a matching If-Match and record a revision under the correlation id', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM note_revision',
        );

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/200')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000018')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Customer called twice; refunded manually.' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 200');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 200 AND id > ? ORDER BY id',
          [lastId],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_SUCCESS);
      });

      it('should write nothing for an update to the current body', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Updated with the same body.' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_SAME_BODY);
      });

      it('should roll the note back when the revision insert fails', async () => {
        await this.ctx.dataSource.query(
          'INSERT INTO note_revision (id, note_id, note_version, title_before, title_after, body_before, body_after, editor_id) VALUES (299, 203, 2, ?, ?, ?, ?, ?)',
          ['Taken', 'Taken', 'Taken before.', 'Taken after.', '1'],
        );

        try {
          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/notes/203')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ body: 'This update is rolled back.' });

          const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');
          const noteRevisionData = await this.ctx.dataSource.query(
            'SELECT id, note_id, note_version, body_after FROM note_revision WHERE note_id = 203 ORDER BY id',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { note: noteData, note_revision: noteRevisionData } },
          }).toEqual(NoteE2EExpected.UPDATE_REVISION_TAKEN);
        } finally {
          await this.ctx.dataSource.query('DELETE FROM note_revision WHERE id = 299');
        }
      });

      it('should answer 500 and roll the note back when the revision table is missing', async () => {
        await this.ctx.dataSource.query('RENAME TABLE note_revision TO note_revision_moved');

        try {
          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/notes/203')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ body: 'This update fails on the revision.' });

          const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { note: noteData } },
          }).toEqual(NoteE2EExpected.UPDATE_REVISION_TABLE_MISSING);
        } finally {
          await this.ctx.dataSource.query('RENAME TABLE note_revision_moved TO note_revision');
        }
      });

      it('should refuse a stale If-Match with 412 and the current version and write nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Updated over a stale version.' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_STALE_IF_MATCH);
      });

      it('should hide the note of another staff user with 404 and write nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .send({ body: 'Not my note.' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_OF_ANOTHER_USER);
      });

      it('should refuse to update a resolved note with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/202')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Too late.' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 202');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 202 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_RESOLVED_NOTE);
      });

      it('should rename the note when only a title is given and record both titles in the revision', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/203')
          .set('If-Match', '1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ title: 'Revision race' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT note_version, title_before, title_after, body_before, body_after FROM note_revision WHERE note_id = 203 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_TITLE);
      });

      it('should keep the title for an empty one and write nothing for the current body', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ title: '', body: 'Updated with the same body.' });

        const noteData = await this.ctx.dataSource.query(
          'SELECT title, body, version FROM note WHERE id = 204',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.UPDATE_EMPTY_TITLE);
      });
    });
  }

  public resolve(): void {
    describe('POST /api/tools/notes/:noteId/resolve', () => {
      it('should resolve a note under a matching If-Match', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/201/resolve')
          .set('If-Match', '1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 201');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_SUCCESS);
      });

      it('should refuse a stale If-Match with 412 and resolve nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/204/resolve')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_STALE_IF_MATCH);
      });

      it('should hide the note of another staff user with 404 and resolve nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/204/resolve')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_OF_ANOTHER_USER);
      });

      it('should keep a resolved note as is', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/202/resolve')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 202');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_RESOLVED_NOTE);
      });
    });
  }

  public delete(): void {
    describe('DELETE /api/tools/notes/:noteId', () => {
      it('should soft-delete a note and hide it from every read', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const noteResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });
        const revisionsResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 200');

        expect({
          response: { status: response.status, body: response.body },
          state: {
            responses: {
              note: { status: noteResponse.status, body: noteResponse.body },
              revisions: { status: revisionsResponse.status, body: revisionsResponse.body },
            },
            database: { note: noteData },
          },
        }).toEqual(NoteE2EExpected.DELETE_SUCCESS);
      });

      it('should hide the note of another staff user with 404 and delete nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.DELETE_OF_ANOTHER_USER);
      });

      it('should refuse a stale If-Match with 412 and delete nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/204')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const noteData = await this.ctx.dataSource.query(
          'SELECT id, version, deleted_at FROM note WHERE id = 204',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.DELETE_STALE_IF_MATCH);
      });

      it('should soft-delete a note under a matching If-Match', async () => {
        try {
          await this.ctx.dataSource.query(
            "INSERT INTO note (id, subject_type, subject_id, title, body, author_id, resolved, version, created_at, updated_at) VALUES (290, 'product', '100', 'Draft', 'Draft', 1, 0, 2, '2026-01-01 00:00:00', '2026-01-01 00:00:00')",
          );

          const response = await request(this.ctx.app.getHttpServer())
            .delete('/api/tools/notes/290')
            .set('If-Match', '2')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

          const noteData = await this.ctx.dataSource.query(
            'SELECT id, version, deleted_at FROM note WHERE id = 290',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { note: noteData } },
          }).toEqual(NoteE2EExpected.DELETE_MATCHING_IF_MATCH);
        } finally {
          await this.ctx.dataSource.query('DELETE FROM note WHERE id = 290');
        }
      });
    });
  }
}
