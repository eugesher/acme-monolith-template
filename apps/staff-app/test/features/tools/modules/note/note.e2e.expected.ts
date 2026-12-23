import { HttpStatus } from '@nestjs/common';

export class NoteE2EExpected {
  public static readonly GET_LIST_BY_SUBJECT = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 2,
        pageCount: 1,
        total: 2,
        data: [
          {
            id: '201',
            subjectType: 'product',
            subjectId: '100',
            title: 'Supplier',
            authorId: '1',
            resolved: false,
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '200',
            subjectType: 'product',
            subjectId: '100',
            title: 'Customer call',
            authorId: '1',
            resolved: false,
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_LIST_RESOLVED = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: '202',
            subjectType: 'product',
            subjectId: '101',
            title: 'Handled',
            authorId: '1',
            resolved: true,
            version: 2,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_LIST_BY_SUBJECT_TYPE = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 3,
        pageCount: 1,
        total: 3,
        data: [
          {
            id: '202',
            subjectType: 'product',
            subjectId: '101',
            title: 'Handled',
            authorId: '1',
            resolved: true,
            version: 2,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '201',
            subjectType: 'product',
            subjectId: '100',
            title: 'Supplier',
            authorId: '1',
            resolved: false,
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: '200',
            subjectType: 'product',
            subjectId: '100',
            title: 'Customer call',
            authorId: '1',
            resolved: false,
            version: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_LIST_SUBJECT_ID_ALONE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'subjectId', messages: ['subjectId must come with subjectType'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_LIST_OWN_NOTES = {
    response: {
      status: HttpStatus.OK,
      body: { page: 1, limit: 20, count: 0, pageCount: 0, total: 0, data: [] },
    },
    state: { changed: [] },
  };
  public static readonly GET_DETAILS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '202',
        subjectType: 'product',
        subjectId: '101',
        title: 'Handled',
        body: 'Already handled.',
        authorId: '1',
        resolved: true,
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_DETAILS_UNKNOWN_NOTE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 299 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_DETAILS_OF_ANOTHER_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 200 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_DETAILS_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'noteId',
              messages: ['noteId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_REVISIONS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 20,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: '200',
            noteId: '202',
            noteVersion: 2,
            titleBefore: 'Handled',
            titleAfter: 'Handled',
            bodyBefore: 'Handled soon.',
            bodyAfter: 'Already handled.',
            editorId: '1',
            correlationId: '5eed0000-0000-4000-8000-000000000001',
            recordedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_REVISIONS_UNKNOWN_NOTE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 299 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_REVISIONS_OF_ANOTHER_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 202 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_REVISIONS_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'noteId',
              messages: ['noteId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_SUCCESS = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        subjectType: 'support-ticket',
        subjectId: 'T-900',
        title: 'Customer called.',
        body: 'Customer called.',
        authorId: '1',
        resolved: false,
        version: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [
          {
            id: expect.stringMatching(/^\d+$/),
            subject_type: 'support-ticket',
            subject_id: 'T-900',
            title: 'Customer called.',
            body: 'Customer called.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: expect.any(Date),
            updated_at: expect.any(Date),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly CREATE_TITLE_TRIMMED = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        subjectType: 'support-ticket',
        subjectId: 'T-901',
        title: 'Refund call',
        body: 'Refunded.',
        authorId: '1',
        resolved: false,
        version: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table note'],
      database: { note: [{ title: 'Refund call', body: 'Refunded.' }] },
    },
  };
  public static readonly CREATE_TITLE_FROM_BODY = {
    response: {
      status: HttpStatus.CREATED,
      body: {
        id: expect.stringMatching(/^\d+$/),
        subjectType: 'support-ticket',
        subjectId: 'T-901',
        title: 'Refunded.',
        body: 'Refunded.',
        authorId: '1',
        resolved: false,
        version: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table note'],
      database: { note: [{ title: 'Refunded.', body: 'Refunded.' }] },
    },
  };
  public static readonly CREATE_BLANK_BODY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'body', messages: ['body must be longer than or equal to 1 characters'] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { note: [] } },
  };
  public static readonly CREATE_TITLE_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'title', messages: ['title must be shorter than or equal to 100 characters'] },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { note: [] } },
  };
  public static readonly UPDATE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '200',
        subjectType: 'product',
        subjectId: '100',
        title: 'Customer call',
        body: 'Customer called twice; refunded manually.',
        authorId: '1',
        resolved: false,
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table note', 'table note_revision'],
      database: {
        note: [
          {
            id: '200',
            subject_type: 'product',
            subject_id: '100',
            title: 'Customer call',
            body: 'Customer called twice; refunded manually.',
            author_id: '1',
            resolved: 0,
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
            deleted_at: null,
          },
        ],
        note_revision: [
          {
            id: expect.stringMatching(/^\d+$/),
            note_id: '200',
            note_version: 2,
            title_before: 'Customer call',
            title_after: 'Customer call',
            body_before: 'Customer called about this.',
            body_after: 'Customer called twice; refunded manually.',
            editor_id: '1',
            correlation_id: 'e2e00000-0000-4000-8000-000000000018',
            recorded_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly UPDATE_SAME_BODY = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '204',
        subjectType: 'ticket',
        subjectId: 'T-2',
        title: 'Updated with the same body.',
        body: 'Updated with the same body.',
        authorId: '1',
        resolved: false,
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '204',
            subject_type: 'ticket',
            subject_id: 'T-2',
            title: 'Updated with the same body.',
            body: 'Updated with the same body.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_REVISION_TAKEN = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'CONFLICT',
        details: null,
        message: 'Resource already exists',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '203',
            subject_type: 'ticket',
            subject_id: 'T-1',
            title: 'Updated while a revision is taken.',
            body: 'Updated while a revision is taken.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
        note_revision: [{ id: '299', note_id: '203', note_version: 2, body_after: 'Taken after.' }],
      },
    },
  };
  public static readonly UPDATE_REVISION_TABLE_MISSING = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'INTERNAL_SERVER_ERROR',
        details: null,
        message: 'Internal Server Error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '203',
            subject_type: 'ticket',
            subject_id: 'T-1',
            title: 'Updated while a revision is taken.',
            body: 'Updated while a revision is taken.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly UPDATE_STALE_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 1 },
        message: 'Note 204: the If-Match version does not match the current version 1',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '204',
            subject_type: 'ticket',
            subject_id: 'T-2',
            title: 'Updated with the same body.',
            body: 'Updated with the same body.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_OF_ANOTHER_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 204 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '204',
            subject_type: 'ticket',
            subject_id: 'T-2',
            title: 'Updated with the same body.',
            body: 'Updated with the same body.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_RESOLVED_NOTE = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'NOTE_RESOLVED',
        details: null,
        message: 'Note 202 is resolved and can no longer be modified',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '202',
            subject_type: 'product',
            subject_id: '101',
            title: 'Handled',
            body: 'Already handled.',
            author_id: '1',
            resolved: 1,
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
        note_revision: [
          {
            id: '200',
            note_id: '202',
            note_version: 2,
            title_before: 'Handled',
            title_after: 'Handled',
            body_before: 'Handled soon.',
            body_after: 'Already handled.',
            editor_id: '1',
            correlation_id: '5eed0000-0000-4000-8000-000000000001',
            recorded_at: new Date('2026-01-01T00:00:00.000Z'),
          },
        ],
      },
    },
  };
  public static readonly UPDATE_TITLE = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '203',
        subjectType: 'ticket',
        subjectId: 'T-1',
        title: 'Revision race',
        body: 'Updated while a revision is taken.',
        authorId: '1',
        resolved: false,
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table note', 'table note_revision'],
      database: {
        note: [
          {
            id: '203',
            subject_type: 'ticket',
            subject_id: 'T-1',
            title: 'Revision race',
            body: 'Updated while a revision is taken.',
            author_id: '1',
            resolved: 0,
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
            deleted_at: null,
          },
        ],
        note_revision: [
          {
            note_version: 2,
            title_before: 'Updated while a revision is taken.',
            title_after: 'Revision race',
            body_before: 'Updated while a revision is taken.',
            body_after: 'Updated while a revision is taken.',
          },
        ],
      },
    },
  };
  public static readonly UPDATE_EMPTY_TITLE = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '204',
        subjectType: 'ticket',
        subjectId: 'T-2',
        title: 'Updated with the same body.',
        body: 'Updated with the same body.',
        authorId: '1',
        resolved: false,
        version: 1,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          { title: 'Updated with the same body.', body: 'Updated with the same body.', version: 1 },
        ],
      },
    },
  };
  public static readonly RESOLVE_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '201',
        subjectType: 'product',
        subjectId: '100',
        title: 'Supplier',
        body: 'Check the supplier.',
        authorId: '1',
        resolved: true,
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: expect.any(String),
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [
          {
            id: '201',
            subject_type: 'product',
            subject_id: '100',
            title: 'Supplier',
            body: 'Check the supplier.',
            author_id: '1',
            resolved: 1,
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly RESOLVE_STALE_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 1 },
        message: 'Note 204: the If-Match version does not match the current version 1',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '204',
            subject_type: 'ticket',
            subject_id: 'T-2',
            title: 'Updated with the same body.',
            body: 'Updated with the same body.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly RESOLVE_OF_ANOTHER_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 204 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '204',
            subject_type: 'ticket',
            subject_id: 'T-2',
            title: 'Updated with the same body.',
            body: 'Updated with the same body.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly RESOLVE_RESOLVED_NOTE = {
    response: {
      status: HttpStatus.OK,
      body: {
        id: '202',
        subjectType: 'product',
        subjectId: '101',
        title: 'Handled',
        body: 'Already handled.',
        authorId: '1',
        resolved: true,
        version: 2,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '202',
            subject_type: 'product',
            subject_id: '101',
            title: 'Handled',
            body: 'Already handled.',
            author_id: '1',
            resolved: 1,
            version: 2,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly DELETE_SUCCESS = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: {
      changed: ['table note'],
      responses: {
        note: {
          status: HttpStatus.NOT_FOUND,
          body: {
            code: 'NOTE_NOT_FOUND',
            details: null,
            message: 'Note 200 was not found',
            statusCode: HttpStatus.NOT_FOUND,
          },
        },
        revisions: {
          status: HttpStatus.NOT_FOUND,
          body: {
            code: 'NOTE_NOT_FOUND',
            details: null,
            message: 'Note 200 was not found',
            statusCode: HttpStatus.NOT_FOUND,
          },
        },
      },
      database: {
        note: [
          {
            id: '200',
            subject_type: 'product',
            subject_id: '100',
            title: 'Customer call',
            body: 'Customer called twice; refunded manually.',
            author_id: '1',
            resolved: 0,
            version: 3,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: expect.any(Date),
            deleted_at: expect.any(Date),
          },
        ],
      },
    },
  };
  public static readonly DELETE_OF_ANOTHER_USER = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 204 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: {
      changed: [],
      database: {
        note: [
          {
            id: '204',
            subject_type: 'ticket',
            subject_id: 'T-2',
            title: 'Updated with the same body.',
            body: 'Updated with the same body.',
            author_id: '1',
            resolved: 0,
            version: 1,
            created_at: new Date('2026-01-01T00:00:00.000Z'),
            updated_at: new Date('2026-01-01T00:00:00.000Z'),
            deleted_at: null,
          },
        ],
      },
    },
  };
  public static readonly DELETE_STALE_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 1 },
        message: 'Note 204: the If-Match version does not match the current version 1',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: { changed: [], database: { note: [{ id: '204', version: 1, deleted_at: null }] } },
  };
  public static readonly DELETE_MATCHING_IF_MATCH = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: {
      changed: ['table note'],
      database: { note: [{ id: '290', version: 3, deleted_at: expect.any(Date) }] },
    },
  };
  public static readonly GET_LIST_OPEN_SECOND_PAGE = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 2,
        limit: 1,
        count: 1,
        pageCount: 2,
        total: 2,
        data: [NoteE2EExpected.GET_LIST_BY_SUBJECT.response.body.data[1]],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_LIST_MALFORMED_RESOLUTION = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [{ field: 'resolved', messages: ['resolved must be a boolean value'] }],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_LIST_INVALID_QUERY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectType',
              messages: [
                'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
              ],
            },
            {
              field: 'subjectId',
              messages: ['subjectId must be shorter than or equal to 64 characters'],
            },
            { field: 'resolved', messages: ['resolved must be a boolean value'] },
            { field: 'page', messages: ['page must be a positive number'] },
            {
              field: 'limit',
              messages: ['limit must not be greater than 100'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_MALFORMED_SUBJECT = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectType',
              messages: [
                'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
              ],
            },
            {
              field: 'subjectId',
              messages: ['subjectId must be longer than or equal to 1 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [], database: { note: [] } },
  };
  public static readonly CREATE_LONGEST = {
    response: { status: HttpStatus.CREATED },
    state: {
      changed: ['table note'],
      database: { note: [{ title_length: '100', body_length: '4000' }] },
    },
  };
  public static readonly CREATE_OTHER_TYPES = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectType',
              messages: [
                'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
                'subjectType must be a string',
              ],
            },
            {
              field: 'subjectId',
              messages: [
                'subjectId must be shorter than or equal to 64 characters',
                'subjectId must be longer than or equal to 1 characters',
                'subjectId must be a string',
              ],
            },
            {
              field: 'title',
              messages: [
                'title must be shorter than or equal to 100 characters',
                'title must be a string',
              ],
            },
            {
              field: 'body',
              messages: [
                'body must be shorter than or equal to 4000 characters',
                'body must be longer than or equal to 1 characters',
                'body must be a string',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly CREATE_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'subjectType',
              messages: [
                'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
              ],
            },
            {
              field: 'subjectId',
              messages: ['subjectId must be shorter than or equal to 64 characters'],
            },
            { field: 'title', messages: ['title must be shorter than or equal to 100 characters'] },
            {
              field: 'body',
              messages: ['body must be shorter than or equal to 4000 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_UNKNOWN_NOTE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_AFTER_CONFLICTS = {
    response: {
      status: HttpStatus.OK,
      body: { body: 'Updated on the fifth attempt.', version: 6 },
    },
    state: {
      changed: ['table note', 'table note_revision'],
      database: {
        note: [
          {
            title: 'Raced',
            body: 'Updated on the fifth attempt.',
            resolved: 0,
            version: 6,
            deleted_at: null,
          },
        ],
        note_revision: [
          {
            note_version: 6,
            title_before: 'Raced',
            title_after: 'Raced',
            body_before: 'Raced note.',
            body_after: 'Updated on the fifth attempt.',
            editor_id: '1',
          },
        ],
      },
    },
  };
  public static readonly UPDATE_CONFLICT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'VERSION_CONFLICT',
        details: { currentVersion: 6 },
        message: 'Note 291 write lost the optimistic race after 5 attempts',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [{ title: 'Raced', body: 'Raced note.', resolved: 0, version: 6, deleted_at: null }],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_OUTRUN_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 2 },
        message: 'Note 291: the If-Match version does not match the current version 2',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [{ title: 'Raced', body: 'Raced note.', resolved: 0, version: 2, deleted_at: null }],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_DELETED_MEANWHILE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 291 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [
          {
            title: 'Raced',
            body: 'Raced note.',
            resolved: 0,
            version: 2,
            deleted_at: new Date('2026-01-02T00:00:00.000Z'),
          },
        ],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_STORED_VERSION_INVALID = {
    response: {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: 'NOTE_VERSION_INVALID',
        details: null,
        message: 'Note.version must be a positive integer, got 0',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
    },
    state: {
      changed: [],
      database: {
        note: [{ title: 'Raced', body: 'Raced note.', resolved: 0, version: 0, deleted_at: null }],
        note_revision: [],
      },
    },
  };
  public static readonly UPDATE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'noteId',
              messages: ['noteId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_MALFORMED_IF_MATCH = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IF_MATCH_INVALID',
        details: null,
        message: 'The If-Match header must be a non-negative integer version',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_OTHER_TYPES = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'title',
              messages: [
                'title must be shorter than or equal to 100 characters',
                'title must be a string',
              ],
            },
            {
              field: 'body',
              messages: [
                'body must be shorter than or equal to 4000 characters',
                'body must be longer than or equal to 1 characters',
                'body must be a string',
              ],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_TOO_LONG = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            { field: 'title', messages: ['title must be shorter than or equal to 100 characters'] },
            {
              field: 'body',
              messages: ['body must be shorter than or equal to 4000 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly UPDATE_EMPTY = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'body',
              messages: ['body must be longer than or equal to 1 characters'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly RESOLVE_CONFLICT = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'VERSION_CONFLICT',
        details: { currentVersion: 6 },
        message: 'Note 291 write lost the optimistic race after 5 attempts',
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [{ title: 'Raced', body: 'Raced note.', resolved: 0, version: 6, deleted_at: null }],
        note_revision: [],
      },
    },
  };
  public static readonly RESOLVE_OUTRUN_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 2 },
        message: 'Note 291: the If-Match version does not match the current version 2',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [{ title: 'Raced', body: 'Raced note.', resolved: 0, version: 2, deleted_at: null }],
        note_revision: [],
      },
    },
  };
  public static readonly RESOLVE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'noteId',
              messages: ['noteId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly RESOLVE_MALFORMED_IF_MATCH = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IF_MATCH_INVALID',
        details: null,
        message: 'The If-Match header must be a non-negative integer version',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly DELETE_UNKNOWN_NOTE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 999 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly DELETE_OUTRUN = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: {
      changed: ['table note'],
      database: {
        note: [
          {
            title: 'Raced',
            body: 'Raced note.',
            resolved: 0,
            version: 3,
            deleted_at: expect.any(Date),
          },
        ],
        note_revision: [],
      },
    },
  };
  public static readonly DELETE_OUTRUN_IF_MATCH = {
    response: {
      status: HttpStatus.PRECONDITION_FAILED,
      body: {
        code: 'VERSION_MISMATCH',
        details: { currentVersion: 2 },
        message: 'Note 291: the If-Match version does not match the current version 2',
        statusCode: HttpStatus.PRECONDITION_FAILED,
      },
    },
    state: {
      changed: ['table note'],
      database: {
        note: [{ title: 'Raced', body: 'Raced note.', resolved: 0, version: 2, deleted_at: null }],
        note_revision: [],
      },
    },
  };
  public static readonly DELETE_REMOVED_MEANWHILE = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'NOTE_NOT_FOUND',
        details: null,
        message: 'Note 291 was not found',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: ['table note'], database: { note: [], note_revision: [] } },
  };
  public static readonly DELETE_INVALID_ID = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'noteId',
              messages: ['noteId must be a positive integer'],
            },
          ],
        },
        message: 'The request is not valid',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
  public static readonly DELETE_MALFORMED_IF_MATCH = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'IF_MATCH_INVALID',
        details: null,
        message: 'The If-Match header must be a non-negative integer version',
        statusCode: HttpStatus.BAD_REQUEST,
      },
    },
    state: { changed: [] },
  };
}
