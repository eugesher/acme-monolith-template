import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { QueueRetryFailedJobCase } from '../queue-retry-failed-job.case';
import type { IQueueRegistryPort } from '../../../outbound';
import type { QueueLoadService } from '../../services/queue-load.service';

describe('QueueRetryFailedJobCase', () => {
  let loadService: jest.Mocked<Pick<QueueLoadService, 'assertJobFailed'>>;
  let registry: jest.Mocked<IQueueRegistryPort>;
  let logger: PinoLoggerMock;
  let retryFailedJobCase: QueueRetryFailedJobCase;

  beforeEach(() => {
    loadService = { assertJobFailed: jest.fn() };
    loadService.assertJobFailed.mockResolvedValue(undefined);
    registry = {
      has: jest.fn(),
      listJobCounts: jest.fn(),
      findFailedJobs: jest.fn(),
      findJobState: jest.fn(),
      retryJob: jest.fn(),
      removeJob: jest.fn(),
    };
    registry.retryJob.mockResolvedValue(undefined);
    logger = makePinoLoggerMock();
    retryFailedJobCase = new QueueRetryFailedJobCase(
      loadService as unknown as QueueLoadService,
      registry,
      logger,
    );
  });

  describe('execute', () => {
    it('retries the job once it is known to be failed and logs who retried it', async () => {
      await retryFailedJobCase.execute({
        queueName: 'ledger-append',
        jobId: '7',
        actorId: '1',
      });

      expect(loadService.assertJobFailed).toHaveBeenCalledWith({
        queueName: 'ledger-append',
        jobId: '7',
      });
      expect(registry.retryJob).toHaveBeenCalledWith({ queueName: 'ledger-append', jobId: '7' });
      expect(logger.info).toHaveBeenCalledWith(
        { queueName: 'ledger-append', jobId: '7', actorId: '1' },
        'Failed job returned to the queue',
      );
    });

    it('retries nothing when the check refuses the job', async () => {
      loadService.assertJobFailed.mockRejectedValue(new Error('not failed'));

      await expect(
        retryFailedJobCase.execute({ queueName: 'ledger-append', jobId: '7', actorId: '1' }),
      ).rejects.toThrow('not failed');
      expect(registry.retryJob).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
