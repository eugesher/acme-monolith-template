import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { QueueDeleteFailedJobCase } from '../queue-delete-failed-job.case';
import type { IQueueRegistryPort } from '../../../outbound';
import type { QueueLoadService } from '../../services/queue-load.service';

describe('QueueDeleteFailedJobCase', () => {
  let loadService: jest.Mocked<Pick<QueueLoadService, 'assertJobFailed'>>;
  let registry: jest.Mocked<IQueueRegistryPort>;
  let logger: PinoLoggerMock;
  let deleteFailedJobCase: QueueDeleteFailedJobCase;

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
    registry.removeJob.mockResolvedValue({ record: { subjectId: '5' } });
    logger = makePinoLoggerMock();
    deleteFailedJobCase = new QueueDeleteFailedJobCase(
      loadService as unknown as QueueLoadService,
      registry,
      logger,
    );
  });

  describe('execute', () => {
    it('removes the job once it is known to be failed and logs its data and who removed it', async () => {
      await deleteFailedJobCase.execute({
        queueName: 'ledger-append',
        jobId: '7',
        actorId: '1',
      });

      expect(loadService.assertJobFailed).toHaveBeenCalledWith({
        queueName: 'ledger-append',
        jobId: '7',
      });
      expect(registry.removeJob).toHaveBeenCalledWith({ queueName: 'ledger-append', jobId: '7' });
      expect(logger.warn).toHaveBeenCalledWith(
        {
          queueName: 'ledger-append',
          jobId: '7',
          actorId: '1',
          data: { record: { subjectId: '5' } },
        },
        'Failed job deleted',
      );
    });

    it('removes nothing when the check refuses the job', async () => {
      loadService.assertJobFailed.mockRejectedValue(new Error('not failed'));

      await expect(
        deleteFailedJobCase.execute({ queueName: 'ledger-append', jobId: '7', actorId: '1' }),
      ).rejects.toThrow('not failed');
      expect(registry.removeJob).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });
});
