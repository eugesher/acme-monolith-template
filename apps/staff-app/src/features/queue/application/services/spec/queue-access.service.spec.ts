import { QueueAccessService } from '../queue-access.service';
import type { IQueueRegistryPort } from '../../../outbound';

describe('QueueAccessService', () => {
  let registry: jest.Mocked<IQueueRegistryPort>;
  let service: QueueAccessService;

  beforeEach(() => {
    registry = {
      has: jest.fn(),
      findJobState: jest.fn(),
      listJobCounts: jest.fn(),
      findFailedJobs: jest.fn(),
      retryJob: jest.fn(),
      removeJob: jest.fn(),
    };
    registry.has.mockReturnValue(true);
    registry.findJobState.mockResolvedValue('failed');
    service = new QueueAccessService(registry);
  });

  describe('assertExists', () => {
    it('passes a known queue', () => {
      expect(() => service.assertExists({ queueName: 'ledger-append' })).not.toThrow();
      expect(registry.has).toHaveBeenCalledWith('ledger-append');
    });

    it('refuses an unknown queue with QUEUE_NOT_FOUND', () => {
      registry.has.mockReturnValue(false);

      expect(() => service.assertExists({ queueName: 'unknown' })).toThrow(
        expect.objectContaining({
          code: 'QUEUE_NOT_FOUND',
          message: 'Queue unknown was not found',
        }) as Error,
      );
    });
  });

  describe('assertJobFailed', () => {
    it('passes a failed job of a known queue', async () => {
      await service.assertJobFailed({ queueName: 'ledger-append', jobId: '7' });

      expect(registry.has).toHaveBeenCalledWith('ledger-append');
      expect(registry.findJobState).toHaveBeenCalledWith({
        queueName: 'ledger-append',
        jobId: '7',
      });
    });

    it('refuses an unknown queue with QUEUE_NOT_FOUND', async () => {
      registry.has.mockReturnValue(false);

      await expect(
        service.assertJobFailed({ queueName: 'unknown', jobId: '7' }),
      ).rejects.toMatchObject({
        code: 'QUEUE_NOT_FOUND',
        message: 'Queue unknown was not found',
      });
      expect(registry.findJobState).not.toHaveBeenCalled();
    });

    it('refuses a missing job with QUEUE_JOB_NOT_FOUND', async () => {
      registry.findJobState.mockResolvedValue(null);

      await expect(
        service.assertJobFailed({ queueName: 'ledger-append', jobId: '7' }),
      ).rejects.toMatchObject({
        code: 'QUEUE_JOB_NOT_FOUND',
        message: 'Job 7 was not found in queue ledger-append',
      });
    });

    it('refuses a job that is not failed with QUEUE_JOB_NOT_FAILED', async () => {
      registry.findJobState.mockResolvedValue('waiting');

      await expect(
        service.assertJobFailed({ queueName: 'ledger-append', jobId: '7' }),
      ).rejects.toMatchObject({
        code: 'QUEUE_JOB_NOT_FAILED',
        message: 'Job 7 of queue ledger-append is waiting, not failed',
      });
    });
  });
});
