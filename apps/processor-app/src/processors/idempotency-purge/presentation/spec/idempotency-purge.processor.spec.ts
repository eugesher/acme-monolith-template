import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { IIdempotencyCorePort } from '@acme-core/contracts/idempotency';

import { IdempotencyPurgeProcessor } from '../idempotency-purge.processor';
import type { IIdempotencyPurgeQueuePayload } from '../../queues';

describe('IdempotencyPurgeProcessor', () => {
  let correlationIds: string[];
  let queue: jest.Mocked<Pick<Queue<IIdempotencyPurgeQueuePayload>, 'upsertJobScheduler'>>;
  let idempotency: jest.Mocked<IIdempotencyCorePort>;
  let logger: PinoLoggerMock;
  let processor: IdempotencyPurgeProcessor;

  beforeEach(() => {
    correlationIds = [];
    queue = { upsertJobScheduler: jest.fn() };
    idempotency = { run: jest.fn(), purge: jest.fn() };
    idempotency.purge.mockImplementation(() => {
      correlationIds.push(CorrelationContextHelper.current('IdempotencyPurgeProcessor'));

      return Promise.resolve();
    });
    logger = makePinoLoggerMock();
    processor = new IdempotencyPurgeProcessor(
      queue as unknown as Queue<IIdempotencyPurgeQueuePayload>,
      idempotency,
      24,
      5,
      logger,
    );
  });

  describe('onApplicationBootstrap', () => {
    it('schedules the purge every five minutes and logs it', async () => {
      await processor.onApplicationBootstrap();

      expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
        'idempotency-purge',
        { pattern: '*/5 * * * *' },
        { name: 'idempotency-purge' },
      );
      expect(logger.info).toHaveBeenCalledWith(
        { pattern: '*/5 * * * *' },
        'Idempotency purge scheduled',
      );
      expect(idempotency.purge).not.toHaveBeenCalled();
    });

    it('lets a failed registration stop the start of the application', async () => {
      queue.upsertJobScheduler.mockRejectedValue(new Error('redis is down'));

      await expect(processor.onApplicationBootstrap()).rejects.toThrow('redis is down');
      expect(logger.info).not.toHaveBeenCalled();
    });
  });

  describe('process', () => {
    it('purges the keys by the two lifetimes of the settings', async () => {
      await processor.process();

      expect(idempotency.purge).toHaveBeenCalledWith({ ttlHours: 24, inFlightTtlMinutes: 5 });
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('opens a new correlation context on every job', async () => {
      await processor.process();
      await processor.process();

      expect(correlationIds).toEqual([
        expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
        expect.stringMatching(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        ),
      ]);
      expect(correlationIds[0]).not.toEqual(correlationIds[1]);
    });

    it('logs a failed purge and leaves it to the next tick', async () => {
      const error = new Error('database is down');

      idempotency.purge.mockRejectedValue(error);

      await expect(processor.process()).resolves.toBeUndefined();
      expect(logger.warn).toHaveBeenCalledWith(
        { err: error },
        'Idempotency purge failed, the next tick retries',
      );
    });
  });
});
