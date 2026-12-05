import { HttpStatus } from '@nestjs/common';
import request from 'supertest';

import type { AppE2EContext } from '../../../context/app-e2e.context';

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
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should filter by resolution', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ resolved: 'true' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should refuse half of a subject filter with 400', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .query({ subjectType: 'product' })
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.BAD_REQUEST);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should list only the notes of the caller, with no permission needed', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });
    });
  }

  public getDetails(): void {
    describe('GET /api/tools/notes/:noteId', () => {
      it('should read one note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should answer 404 for a missing note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/299')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should hide the note of another staff user with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });
    });
  }

  public getRevisions(): void {
    describe('GET /api/tools/notes/:noteId/revisions', () => {
      it('should list the revisions of a note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.OK);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should answer 404 for the revisions of a missing note', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/299/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
      });

      it('should hide the revisions of a note of another staff user with 404', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/202/revisions')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        expect({ response: { body: response.body } }).toMatchSnapshot();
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
          .send({ subjectType: 'support-ticket', subjectId: 'T-900', body: 'Customer called.' })
          .expect(HttpStatus.CREATED);

        const noteData = await this.ctx.dataSource.query(
          'SELECT * FROM note WHERE id > ? ORDER BY id',
          [lastId],
        );

        const actual = {
          response: { body: response.body },
          db: { note: noteData },
        };

        expect(actual).toMatchSnapshot({
          response: {
            body: {
              id: expect.any(String),
              createdAt: expect.any(String),
              updatedAt: expect.any(String),
            },
          },
          db: {
            note: [
              {
                id: expect.any(String),
                created_at: expect.any(Date),
                updated_at: expect.any(Date),
              },
            ],
          },
        });
        expect(actual).toMatchObject({ db: { note: [{ id: response.body.id }] } });
        expect(Number(response.body.id)).toBeGreaterThan(Number(lastId));
      });

      it.each([
        ['keep a given title, trimmed', '  Refund call  '],
        ['take the start of the body as the title for a blank one', '   '],
      ])('should %s', async (_case, title) => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ subjectType: 'support-ticket', subjectId: 'T-901', title, body: 'Refunded.' })
          .expect(HttpStatus.CREATED);

        const noteData = await this.ctx.dataSource.query(
          'SELECT title, body FROM note WHERE id = ?',
          [response.body.id],
        );

        const actual = {
          response: { body: response.body },
          db: { note: noteData },
        };

        expect(actual).toMatchSnapshot({
          response: {
            body: {
              id: expect.any(String),
              createdAt: expect.any(String),
              updatedAt: expect.any(String),
            },
          },
        });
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
          })
          .expect(HttpStatus.BAD_REQUEST);

        const noteData = await this.ctx.dataSource.query('SELECT id FROM note WHERE id > ?', [
          lastId,
        ]);

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot();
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
          .send({ body: 'Customer called twice; refunded manually.' })
          .expect(HttpStatus.OK);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 200');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 200 ORDER BY id',
        );

        const actual = {
          response: { body: response.body },
          db: { note: noteData, note_revision: noteRevisionData },
        };

        expect(actual).toMatchSnapshot({
          response: { body: { updatedAt: expect.any(String) } },
          db: {
            note: [{ updated_at: expect.any(Date) }],
            note_revision: [{ id: expect.any(String), recorded_at: expect.any(Date) }],
          },
        });
        expect(Number(actual.db.note_revision[0].id)).toBeGreaterThan(Number(lastId));
      });

      it('should write nothing for an update to the current body', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Updated with the same body.' })
          .expect(HttpStatus.OK);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { body: response.body },
          db: { note: noteData, note_revision: noteRevisionData },
        }).toMatchSnapshot();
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
            .send({ body: 'This update is rolled back.' })
            .expect(HttpStatus.CONFLICT);

          const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');
          const noteRevisionData = await this.ctx.dataSource.query(
            'SELECT id, note_id, note_version, body_after FROM note_revision WHERE note_id = 203 ORDER BY id',
          );

          expect({
            response: { body: response.body },
            db: { note: noteData, note_revision: noteRevisionData },
          }).toMatchSnapshot();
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
            .send({ body: 'This update fails on the revision.' })
            .expect(HttpStatus.INTERNAL_SERVER_ERROR);

          const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');

          expect({
            response: { body: response.body },
            db: { note: noteData },
          }).toMatchSnapshot();
        } finally {
          await this.ctx.dataSource.query('RENAME TABLE note_revision_moved TO note_revision');
        }
      });

      it('should refuse a stale If-Match with 412 and the current version and write nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Updated over a stale version.' })
          .expect(HttpStatus.PRECONDITION_FAILED);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { body: response.body },
          db: { note: noteData, note_revision: noteRevisionData },
        }).toMatchSnapshot();
      });

      it('should hide the note of another staff user with 404 and write nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .send({ body: 'Not my note.' })
          .expect(HttpStatus.NOT_FOUND);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 204 ORDER BY id',
        );

        expect({
          response: { body: response.body },
          db: { note: noteData, note_revision: noteRevisionData },
        }).toMatchSnapshot();
      });

      it('should refuse to update a resolved note with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/202')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ body: 'Too late.' })
          .expect(HttpStatus.CONFLICT);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 202');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT * FROM note_revision WHERE note_id = 202 ORDER BY id',
        );

        expect({
          response: { body: response.body },
          db: { note: noteData, note_revision: noteRevisionData },
        }).toMatchSnapshot();
      });

      it('should rename the note when a title is given and record both titles in the revision', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/203')
          .set('If-Match', '1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ title: 'Revision race', body: 'Updated while a revision is taken.' })
          .expect(HttpStatus.OK);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 203');
        const noteRevisionData = await this.ctx.dataSource.query(
          'SELECT note_version, title_before, title_after, body_before, body_after FROM note_revision WHERE note_id = 203 ORDER BY id',
        );

        const actual = {
          response: { body: response.body },
          db: { note: noteData, note_revision: noteRevisionData },
        };

        expect(actual).toMatchSnapshot({
          response: { body: { updatedAt: expect.any(String) } },
          db: { note: [{ updated_at: expect.any(Date) }] },
        });
      });

      it('should keep the title for an empty one and write nothing for the current body', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .patch('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .send({ title: '', body: 'Updated with the same body.' })
          .expect(HttpStatus.OK);

        const noteData = await this.ctx.dataSource.query(
          'SELECT title, body, version FROM note WHERE id = 204',
        );

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot();
      });
    });
  }

  public resolve(): void {
    describe('POST /api/tools/notes/:noteId/resolve', () => {
      it('should resolve a note under a matching If-Match', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/201/resolve')
          .set('If-Match', '1')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.OK);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 201');

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot({
          response: { body: { updatedAt: expect.any(String) } },
          db: { note: [{ updated_at: expect.any(Date) }] },
        });
      });

      it('should refuse a stale If-Match with 412 and resolve nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/204/resolve')
          .set('If-Match', '7')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.PRECONDITION_FAILED);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot();
      });

      it('should hide the note of another staff user with 404 and resolve nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/204/resolve')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot();
      });

      it('should refuse to resolve a resolved note with 409', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .post('/api/tools/notes/202/resolve')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.CONFLICT);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 202');

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot();
      });
    });
  }

  public delete(): void {
    describe('DELETE /api/tools/notes/:noteId', () => {
      it('should soft-delete a note and hide it from every read', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.NO_CONTENT);
        const getOneResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);
        const getRevisionsResponse = await request(this.ctx.app.getHttpServer())
          .get('/api/tools/notes/200/revisions')
          .auth(this.ctx.accessTokenAsAdmin, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 200');

        expect({
          response: { body: response.body },
          getOne: { body: getOneResponse.body },
          getRevisions: { body: getRevisionsResponse.body },
          db: { note: noteData },
        }).toMatchSnapshot({
          db: { note: [{ updated_at: expect.any(Date), deleted_at: expect.any(Date) }] },
        });
      });

      it('should hide the note of another staff user with 404 and delete nothing', async () => {
        const response = await request(this.ctx.app.getHttpServer())
          .delete('/api/tools/notes/204')
          .auth(this.ctx.accessTokenAsViewer, { type: 'bearer' })
          .expect(HttpStatus.NOT_FOUND);

        const noteData = await this.ctx.dataSource.query('SELECT * FROM note WHERE id = 204');

        expect({
          response: { body: response.body },
          db: { note: noteData },
        }).toMatchSnapshot();
      });
    });
  }
}
