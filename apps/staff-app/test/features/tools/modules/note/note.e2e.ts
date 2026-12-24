import request from 'supertest';

import { E2EFaultHelper } from '@acme-libs/testing';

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
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectType: 'product', subjectId: '100' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_BY_SUBJECT);
        expect(changed).toEqual({});
      });

      it('should filter by resolution', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ resolved: 'true' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_RESOLVED);
        expect(changed).toEqual({});
      });

      it('should list the notes of one subject type', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectType: 'product' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_BY_SUBJECT_TYPE);
        expect(changed).toEqual({});
      });

      it('should refuse a subject id without its type with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectId: '100' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_SUBJECT_ID_ALONE);
        expect(changed).toEqual({});
      });

      it('should list only the notes of the caller, with no permission needed', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_OWN_NOTES);
        expect(changed).toEqual({});
      });

      it('should list the open notes in the asked page window', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ resolved: 'false', page: 2, limit: 1, subjectType: 'product', subjectId: '100' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_OPEN_SECOND_PAGE);
        expect(changed).toEqual({});
      });

      it('should refuse a resolution that is neither true nor false with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ resolved: 'maybe' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_MALFORMED_RESOLUTION);
        expect(changed).toEqual({});
      });

      it('should name every broken rule of the query with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get(
            `/api/tools/notes?subjectType=Order&subjectId=${'9'.repeat(65)}&resolved=yes&page=0&limit=101`,
          )
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_LIST_INVALID_QUERY);
        expect(changed).toEqual({});
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/tools/notes/:noteId', () => {
      it('should read one note', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_DETAILS_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer 404 for a missing note', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/299')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_DETAILS_UNKNOWN_NOTE);
        expect(changed).toEqual({});
      });

      it('should hide the note of another staff user with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_DETAILS_OF_ANOTHER_USER);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/abc')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_DETAILS_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public getRevisions(): void {
    describe('GET /api/tools/notes/:noteId/revisions', () => {
      it('should list the revisions of a note', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_REVISIONS_SUCCESS);
        expect(changed).toEqual({});
      });

      it('should answer 404 for the revisions of a missing note', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/299/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_REVISIONS_UNKNOWN_NOTE);
        expect(changed).toEqual({});
      });

      it('should hide the revisions of a note of another staff user with 404', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202/revisions')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_REVISIONS_OF_ANOTHER_USER);
        expect(changed).toEqual({});
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/abc/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.GET_REVISIONS_INVALID_ID);
        expect(changed).toEqual({});
      });
    });
  }

  public create(): void {
    describe('POST /api/tools/notes', () => {
      it('should create an unresolved note on an opaque subject', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-900', body: 'Customer called.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query(
          'SELECT * FROM note WHERE id > ? ORDER BY id',
          [lastId],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_SUCCESS);
        expect(changed).toEqual({ database: ['note'] });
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
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-901', title, body: 'Refunded.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query(
          'SELECT title, body FROM note WHERE id = ?',
          [response.body.id],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(expected);
        expect(changed).toEqual({ database: ['note'] });
      });

      it('should refuse a title longer than 100 with 400 and write nothing', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({
            subjectType: 'support-ticket',
            subjectId: 'T-902',
            title: 't'.repeat(101),
            body: 'Refunded.',
          });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT id FROM note WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_TITLE_TOO_LONG);
        expect(changed).toEqual({});
      });

      it('should refuse a blank body with 400 from validation and write nothing', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-903', body: '   ' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT id FROM note WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_BLANK_BODY);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed subject with 400 from validation and write nothing', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'Support Ticket', subjectId: '   ', body: 'Malformed subject.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT id FROM note WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.CREATE_MALFORMED_SUBJECT);
        expect(changed).toEqual({});
      });

      it('should count the title and the body in characters and keep the longest ones', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query('SELECT MAX(id) AS lastId FROM note');

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/tools/notes')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({
              subjectType: 'support-ticket',
              subjectId: 'T-904',
              title: '📝'.repeat(100),
              body: '📝'.repeat(4000),
            });

          const changed = await this.ctx.changedSince(arrangedState);
          const noteData = await this.ctx.dataSource.query(
            'SELECT CHAR_LENGTH(title) AS title_length, CHAR_LENGTH(body) AS body_length FROM note WHERE id > ?',
            [lastId],
          );

          expect({
            response: { status: response.status },
            state: { database: { note: noteData } },
          }).toEqual(NoteE2EExpected.CREATE_LONGEST);
          expect(changed).toEqual({ database: ['note'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM note WHERE id > ?', [lastId]);
        }
      });

      it.each([
        [
          'a body of other types',
          { subjectType: 7, subjectId: 7, title: 7, body: 7 },
          NoteE2EExpected.CREATE_OTHER_TYPES,
        ],
        [
          'a body of values too long',
          {
            subjectType: 's'.repeat(65),
            subjectId: '9'.repeat(65),
            title: 't'.repeat(101),
            body: 'b'.repeat(4001),
          },
          NoteE2EExpected.CREATE_TOO_LONG,
        ],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .post('/api/tools/notes')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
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
    describe('PATCH /api/tools/notes/:noteId', () => {
      it('should rewrite the body under a matching If-Match and record a revision under the correlation id', async () => {
        const [{ lastId }] = await this.ctx.dataSource.query(
          'SELECT MAX(id) AS lastId FROM note_revision',
        );
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/200')
          .set('If-Match', '1')
          .set('x-correlation-id', 'e2e00000-0000-4000-8000-000000000018')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Customer called twice; refunded manually.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 200');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 200 AND id > ? ORDER BY id',
          [lastId],
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_SUCCESS);
        expect(changed).toEqual({ database: ['note', 'note_revision'] });
      });

      it('should write nothing for an update to the current body', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Updated with the same body.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_SAME_BODY);
        expect(changed).toEqual({});
      });

      it('should roll the note back when the revision insert fails', async () => {
        await this.ctx.dataSource.query(
          'INSERT INTO note_revision (id, note_id, note_version, title_before, title_after, body_before, body_after, editor_id) VALUES (299, 203, 2, ?, ?, ?, ?, ?)',
          ['Taken', 'Taken', 'Taken before.', 'Taken after.', '1'],
        );

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/notes/203')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ body: 'This update is rolled back.' });

          const changed = await this.ctx.changedSince(arrangedState);
          const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');
          const noteRevisionData = await this.ctx.dataSource.query(
            'SELECT id, note_id, note_version, body_after FROM note_revision WHERE note_id = 203 ORDER BY id',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { note: noteData, note_revision: noteRevisionData } },
          }).toEqual(NoteE2EExpected.UPDATE_REVISION_TAKEN);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('DELETE FROM note_revision WHERE id = 299');
        }
      });

      it('should answer 500 and roll the note back when the revision table is missing', async () => {
        await this.ctx.dataSource.query('RENAME TABLE note_revision TO note_revision_moved');

        try {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/notes/203')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ body: 'This update fails on the revision.' });

          const changed = await this.ctx.changedSince(arrangedState);
          const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { note: noteData } },
          }).toEqual(NoteE2EExpected.UPDATE_REVISION_TABLE_MISSING);
          expect(changed).toEqual({});
        } finally {
          await this.ctx.dataSource.query('RENAME TABLE note_revision_moved TO note_revision');
        }
      });

      it('should refuse a stale If-Match with 412 and the current version and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Updated over a stale version.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_STALE_IF_MATCH);
        expect(changed).toEqual({});
      });

      it('should hide the note of another staff user with 404 and write nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .send({ body: 'Not my note.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_OF_ANOTHER_USER);
        expect(changed).toEqual({});
      });

      it('should refuse to update a resolved note with 409', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/202')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Too late.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 202');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 202 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_RESOLVED_NOTE);
        expect(changed).toEqual({});
      });

      it('should rename the note when only a title is given and record both titles in the revision', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/203')
          .set('If-Match', '1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ title: 'Revision race' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT note_version, title_before, title_after, body_before, body_after FROM note_revision WHERE note_id = 203 ORDER BY id',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData, note_revision: noteRevisionData } },
        }).toEqual(NoteE2EExpected.UPDATE_TITLE);
        expect(changed).toEqual({ database: ['note', 'note_revision'] });
      });

      it('should keep the title for an empty one and write nothing for the current body', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ title: '', body: 'Updated with the same body.' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query(
          'SELECT title, body, version FROM note WHERE id = 204',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.UPDATE_EMPTY_TITLE);
        expect(changed).toEqual({});
      });

      it('should answer 404 for an unknown note', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/999')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Unknown note.' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.UPDATE_UNKNOWN_NOTE);
        expect(changed).toEqual({});
      });

      it('should read the note again after another write got ahead and update it with one revision', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            4,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/tools/notes/291')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
                .send({ body: 'Updated on the fifth attempt.' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: {
              status: response.status,
              body: { body: response.body.body, version: response.body.version },
            },
            state,
          }).toEqual(NoteE2EExpected.UPDATE_AFTER_CONFLICTS);
          expect(changed).toEqual({ database: ['note', 'note_revision'] });
        });
      });

      it('should answer 409 with the current version when another write gets ahead of every attempt', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            Infinity,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/tools/notes/291')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
                .send({ body: 'Never updated.' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.UPDATE_CONFLICT);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should answer 412 without a second attempt when another write gets ahead of a matching If-Match', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            1,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/tools/notes/291')
                .set('If-Match', '1')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
                .send({ body: 'Outrun with a version.' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.UPDATE_OUTRUN_IF_MATCH);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should answer 404 when the note is deleted during the update', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^UPDATE `note`/,
              action: () =>
                this.ctx.dataSource.query(
                  "UPDATE note SET deleted_at = '2026-01-02 00:00:00', version = 2 WHERE id = 291",
                ),
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .patch('/api/tools/notes/291')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
                .send({ body: 'Deleted meanwhile.' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.UPDATE_DELETED_MEANWHILE);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should answer 500 for a stored version of zero and keep the note', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/notes/291')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
            .send({ body: 'Updated at version zero.' });

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.UPDATE_STORED_VERSION_INVALID);
          expect(changed).toEqual({});
        }, 0);
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/abc')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'A new body' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.UPDATE_INVALID_ID);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .set('If-Match', 'not-a-number')
          .send({ body: 'A new body' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.UPDATE_MALFORMED_IF_MATCH);
        expect(changed).toEqual({});
      });

      it.each([
        ['a body of other types', { title: 7, body: null }, NoteE2EExpected.UPDATE_OTHER_TYPES],
        [
          'a body of values too long',
          { title: 't'.repeat(101), body: 'b'.repeat(4001) },
          NoteE2EExpected.UPDATE_TOO_LONG,
        ],
        ['an empty body', { body: ' ' }, NoteE2EExpected.UPDATE_EMPTY],
      ])(
        'should name every broken rule of %s with 400 from validation',
        async (_case, body, expected) => {
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .patch('/api/tools/notes/200')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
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

  public resolve(): void {
    describe('POST /api/tools/notes/:noteId/resolve', () => {
      it('should resolve a note under a matching If-Match', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/201/resolve')
          .set('If-Match', '1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 201');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_SUCCESS);
        expect(changed).toEqual({ database: ['note'] });
      });

      it('should refuse a stale If-Match with 412 and resolve nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/204/resolve')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_STALE_IF_MATCH);
        expect(changed).toEqual({});
      });

      it('should hide the note of another staff user with 404 and resolve nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/204/resolve')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_OF_ANOTHER_USER);
        expect(changed).toEqual({});
      });

      it('should keep a resolved note as is', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/202/resolve')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 202');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.RESOLVE_RESOLVED_NOTE);
        expect(changed).toEqual({});
      });

      it('should answer 409 with the current version when another write gets ahead of every attempt', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            Infinity,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/tools/notes/291/resolve')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.RESOLVE_CONFLICT);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should answer 412 when another write gets ahead of a matching If-Match', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.outrun(
            1,
            async () =>
              await request(this.ctx.app.getHttpServer())
                .post('/api/tools/notes/291/resolve')
                .set('If-Match', '1')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.RESOLVE_OUTRUN_IF_MATCH);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/abc/resolve')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.RESOLVE_INVALID_ID);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/200/resolve')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .set('If-Match', 'not-a-number');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.RESOLVE_MALFORMED_IF_MATCH);
        expect(changed).toEqual({});
      });
    });
  }

  public delete(): void {
    describe('DELETE /api/tools/notes/:noteId', () => {
      it('should soft-delete a note and hide it from every read', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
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
        expect(changed).toEqual({ database: ['note'] });
      });

      it('should hide the note of another staff user with 404 and delete nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.DELETE_OF_ANOTHER_USER);
        expect(changed).toEqual({});
      });

      it('should refuse a stale If-Match with 412 and delete nothing', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/204')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);
        const noteData = await this.ctx.dataSource.query(
          'SELECT id, version, deleted_at FROM note WHERE id = 204',
        );

        expect({
          response: { status: response.status, body: response.body },
          state: { database: { note: noteData } },
        }).toEqual(NoteE2EExpected.DELETE_STALE_IF_MATCH);
        expect(changed).toEqual({});
      });

      it('should soft-delete a note under a matching If-Match', async () => {
        try {
          await this.ctx.dataSource.query(
            "INSERT INTO note (id, subject_type, subject_id, title, body, author_id, resolved, version, created_at, updated_at) VALUES (290, 'product', '100', 'Draft', 'Draft', 1, 0, 2, '2026-01-01 00:00:00', '2026-01-01 00:00:00')",
          );
          const arrangedState = await this.ctx.readState();

          const response = await request(this.ctx.app.getHttpServer())
            .delete('/api/tools/notes/290')
            .set('If-Match', '2')
            .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

          const changed = await this.ctx.changedSince(arrangedState);
          const noteData = await this.ctx.dataSource.query(
            'SELECT id, version, deleted_at FROM note WHERE id = 290',
          );

          expect({
            response: { status: response.status, body: response.body },
            state: { database: { note: noteData } },
          }).toEqual(NoteE2EExpected.DELETE_MATCHING_IF_MATCH);
          expect(changed).toEqual({ database: ['note'] });
        } finally {
          await this.ctx.dataSource.query('DELETE FROM note WHERE id = 290');
        }
      });

      it('should answer 404 for an unknown note', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/999')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.DELETE_UNKNOWN_NOTE);
        expect(changed).toEqual({});
      });

      it('should delete the note without If-Match when another write gets ahead', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.beforeLock(
            async () =>
              await request(this.ctx.app.getHttpServer())
                .delete('/api/tools/notes/291')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.DELETE_OUTRUN);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should answer 412 and keep the note when another write gets ahead of a matching If-Match', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await this.beforeLock(
            async () =>
              await request(this.ctx.app.getHttpServer())
                .delete('/api/tools/notes/291')
                .set('If-Match', '1')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.DELETE_OUTRUN_IF_MATCH);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should answer 404 when another request removes the note first', async () => {
        await this.withNote(async () => {
          const arrangedState = await this.ctx.readState();

          const response = await E2EFaultHelper.beforeStatement(
            {
              dataSource: this.ctx.dataSource,
              pattern: /^SELECT .* FROM `note` .* FOR UPDATE/,
              action: () => this.ctx.dataSource.query('DELETE FROM note WHERE id = 291'),
            },
            async () =>
              await request(this.ctx.app.getHttpServer())
                .delete('/api/tools/notes/291')
                .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' }),
          );

          const changed = await this.ctx.changedSince(arrangedState);
          const state = await this.stateOf();

          expect({
            response: { status: response.status, body: response.body },
            state,
          }).toEqual(NoteE2EExpected.DELETE_REMOVED_MEANWHILE);
          expect(changed).toEqual({ database: ['note'] });
        });
      });

      it('should refuse an id that is not a positive integer with 400 from validation', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/abc')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' });

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.DELETE_INVALID_ID);
        expect(changed).toEqual({});
      });

      it('should refuse a malformed If-Match with 400', async () => {
        const arrangedState = await this.ctx.readState();

        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .set('If-Match', 'not-a-number');

        const changed = await this.ctx.changedSince(arrangedState);

        expect({
          response: { status: response.status, body: response.body },
        }).toEqual(NoteE2EExpected.DELETE_MALFORMED_IF_MATCH);
        expect(changed).toEqual({});
      });
    });
  }

  private async withNote<T>(work: () => Promise<T>, version = 1): Promise<T> {
    await this.ctx.dataSource.query(
      "INSERT INTO note (id, subject_type, subject_id, title, body, author_id, resolved, version, created_at, updated_at) VALUES (291, 'ticket', 'T-291', 'Raced', 'Raced note.', 1, 0, ?, '2026-01-01 00:00:00', '2026-01-01 00:00:00')",
      [version],
    );

    try {
      return await work();
    } finally {
      await this.ctx.dataSource.query('DELETE FROM note_revision WHERE note_id = 291');
      await this.ctx.dataSource.query('DELETE FROM note WHERE id = 291');
    }
  }

  private async outrun<T>(times: number, work: () => Promise<T>): Promise<T> {
    let writes = 0;

    return await E2EFaultHelper.beforeStatement(
      {
        dataSource: this.ctx.dataSource,
        pattern: /^UPDATE `note`/,
        action: async () => {
          if (writes < times) {
            writes += 1;
            await this.ctx.dataSource.query('UPDATE note SET version = version + 1 WHERE id = 291');
          }
        },
      },
      work,
    );
  }

  private async beforeLock<T>(work: () => Promise<T>): Promise<T> {
    let isDone = false;

    return await E2EFaultHelper.beforeStatement(
      {
        dataSource: this.ctx.dataSource,
        pattern: /^SELECT .* FROM `note` .* FOR UPDATE/,
        action: async () => {
          if (!isDone) {
            isDone = true;
            await this.ctx.dataSource.query('UPDATE note SET version = version + 1 WHERE id = 291');
          }
        },
      },
      work,
    );
  }

  private async stateOf(): Promise<object> {
    const noteData = await this.ctx.dataSource.query(
      'SELECT title, body, resolved, version, deleted_at FROM note WHERE id = 291',
    );
    const noteRevisionData = await this.ctx.dataSource.query(
      'SELECT note_version, title_before, title_after, body_before, body_after, editor_id FROM note_revision WHERE note_id = 291 ORDER BY id',
    );

    return { database: { note: noteData, note_revision: noteRevisionData } };
  }
}
