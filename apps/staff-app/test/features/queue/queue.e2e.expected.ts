import { HttpStatus } from '@nestjs/common';

export class QueueE2EExpected {
  public static readonly GET_MANY_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        data: [
          {
            name: 'ledger-append',
            paused: false,
            jobCounts: { active: 0, completed: 0, failed: 0, delayed: 0, waiting: 0 },
          },
          {
            name: 'product-stock-post-subtract',
            paused: false,
            jobCounts: { active: 0, completed: 0, failed: 0, delayed: 0, waiting: 0 },
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_FAILED_JOBS_SUCCESS = {
    response: {
      status: HttpStatus.OK,
      body: {
        page: 1,
        limit: 10,
        count: 1,
        pageCount: 1,
        total: 1,
        data: [
          {
            id: expect.stringMatching(/^\d+$/),
            payload: {
              operationKey: 'e2e-queue:1',
              subjectType: 'product',
              subjectId: '200',
              action: 'product-created',
              actorType: 'staff-user',
              actorId: '2',
              payload: {},
              occurredAt: '2026-01-06T08:00:00.000Z',
              correlationId: 'e2e00000-0000-4000-8000-000000000009',
            },
            attempts: 1,
            attemptsMade: 1,
            failedReason: 'The e2e case failed the record',
            stacktrace: [expect.any(String)],
            createdAt: expect.any(String),
            processedAt: expect.any(String),
            failedAt: expect.any(String),
          },
        ],
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_FAILED_JOBS_WITHOUT_TIMES = {
    response: { status: HttpStatus.OK, times: [{ processedAt: null, failedAt: null }] },
    state: { changed: [] },
  };
  public static readonly GET_FAILED_JOBS_LATEST_FIRST = {
    response: { status: HttpStatus.OK, body: { total: 2 } },
    state: { changed: [] },
  };
  public static readonly GET_FAILED_JOBS_UNKNOWN_QUEUE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'queueName',
              messages: [
                'queueName must be one of the following values: ledger-append, product-stock-post-subtract',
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
  public static readonly RETRY_FAILED_JOB_SUCCESS = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: {
      changed: ['queue ledger-append'],
      jobState: 'waiting',
      ledgerAppendQueueFailedCount: 0,
      queues: {
        ledgerAppend: [
          {
            operationKey: 'e2e-queue:2',
            subjectType: 'product',
            subjectId: '201',
            action: 'product-archived',
            actorType: 'staff-user',
            actorId: '2',
            payload: { sku: 'SKU-0004', previousStatus: 'active' },
            occurredAt: '2026-01-06T09:00:00.000Z',
            correlationId: 'e2e00000-0000-4000-8000-000000000010',
          },
        ],
      },
    },
  };
  public static readonly RETRY_FAILED_JOB_NOT_FAILED = {
    response: {
      status: HttpStatus.CONFLICT,
      body: {
        code: 'QUEUE_JOB_NOT_FAILED',
        details: null,
        message: expect.stringMatching(/^Job \d+ of queue ledger-append is delayed, not failed$/),
        statusCode: HttpStatus.CONFLICT,
      },
    },
    state: { changed: [] },
  };
  public static readonly RETRY_FAILED_JOB_UNKNOWN_JOB = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'QUEUE_JOB_NOT_FOUND',
        details: null,
        message: 'Job 999999 was not found in queue ledger-append',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly RETRY_FAILED_JOB_UNKNOWN_QUEUE = {
    response: {
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: 'VALIDATION_FAILED',
        details: {
          fields: [
            {
              field: 'queueName',
              messages: [
                'queueName must be one of the following values: ledger-append, product-stock-post-subtract',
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
  public static readonly DELETE_FAILED_JOB_LONG_ID = {
    response: {
      status: HttpStatus.URI_TOO_LONG,
      body: {
        code: 'URI_TOO_LONG',
        details: null,
        message: 'Route parameter too long',
        statusCode: HttpStatus.URI_TOO_LONG,
      },
    },
    state: { changed: [] },
  };
  public static readonly RETRY_FAILED_JOB_LONG_ID = {
    response: {
      status: HttpStatus.URI_TOO_LONG,
      body: {
        code: 'URI_TOO_LONG',
        details: null,
        message: 'Route parameter too long',
        statusCode: HttpStatus.URI_TOO_LONG,
      },
    },
    state: { changed: [] },
  };
  public static readonly DELETE_FAILED_JOB_SUCCESS = {
    response: { status: HttpStatus.NO_CONTENT, body: {} },
    state: {
      changed: ['queue ledger-append'],
      jobState: 'unknown',
      ledgerAppendQueueFailedCount: 0,
    },
  };
  public static readonly DELETE_FAILED_JOB_UNKNOWN_JOB = {
    response: {
      status: HttpStatus.NOT_FOUND,
      body: {
        code: 'QUEUE_JOB_NOT_FOUND',
        details: null,
        message: 'Job 999999 was not found in queue ledger-append',
        statusCode: HttpStatus.NOT_FOUND,
      },
    },
    state: { changed: [] },
  };
  public static readonly GET_FAILED_JOBS_EMPTY = {
    response: {
      status: HttpStatus.OK,
      body: { page: 1, limit: 20, count: 0, pageCount: 0, total: 0, data: [] },
    },
    state: { changed: [] },
  };
}
