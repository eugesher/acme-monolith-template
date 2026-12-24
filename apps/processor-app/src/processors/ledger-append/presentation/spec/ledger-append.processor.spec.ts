import type { Job } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { LedgerAppendProcessor } from '../ledger-append.processor';
import type { LedgerAppendProcessCase } from '../../application';

describe('LedgerAppendProcessor', () => {
  let correlationIds: string[];
  let job: Job<ILedgerAppendQueuePayload>;
  let processCase: jest.Mocked<Pick<LedgerAppendProcessCase, 'execute'>>;
  let logger: PinoLoggerMock;
  let processor: LedgerAppendProcessor;

  beforeEach(() => {
    correlationIds = [];
    job = {
      data: {
        operationKey: 'product-created:12',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-created',
        actorType: 'staff-user',
        actorId: '2',
        payload: { sku: 'SKU-0001' },
        occurredAt: '2026-01-05T08:00:00.000Z',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
      },
      attemptsMade: 2,
      opts: { attempts: 3 },
    } as unknown as Job<ILedgerAppendQueuePayload>;
    processCase = { execute: jest.fn() };
    processCase.execute.mockImplementation(() => {
      correlationIds.push(CorrelationContextHelper.current('LedgerAppendProcessCase'));

      return Promise.resolve();
    });
    logger = makePinoLoggerMock();
    processor = new LedgerAppendProcessor(
      processCase as unknown as LedgerAppendProcessCase,
      logger,
    );
  });

  describe('process', () => {
    it('appends the record inside the correlation context of the producer', async () => {
      await processor.process(job);

      expect(processCase.execute).toHaveBeenCalledWith({
        operationKey: 'product-created:12',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-created',
        actorType: 'staff-user',
        actorId: '2',
        payload: { sku: 'SKU-0001' },
        occurredAt: '2026-01-05T08:00:00.000Z',
      });
      expect(correlationIds).toEqual(['c0ffee00-0000-4000-8000-000000000001']);
    });

    it('passes a failing append through, so BullMQ retries the job', async () => {
      processCase.execute.mockRejectedValue(new Error('deadlock'));

      await expect(processor.process(job)).rejects.toThrow('deadlock');
    });
  });

  describe('onWorkerFailed', () => {
    it('reports a failed attempt inside the correlation context of the producer', async () => {
      const error = new Error('deadlock');

      logger.warn.mockImplementation(() => {
        correlationIds.push(CorrelationContextHelper.current('LedgerAppendProcessor'));
      });

      await processor.onWorkerFailed(job, error);

      expect(logger.warn).toHaveBeenCalledWith(
        { operationKey: 'product-created:12', attempt: 2, attempts: 3, err: error },
        'Ledger record failed, Bull retries the job',
      );
      expect(correlationIds).toEqual(['c0ffee00-0000-4000-8000-000000000001']);
    });
  });
});
