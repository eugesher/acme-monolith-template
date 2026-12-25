import { QueueGetFailedJobsCase } from '../queue-get-failed-jobs.case';
import type { IQueueRegistryPort } from '../../../outbound';
import type { QueueLoadService } from '../../services/queue-load.service';

describe('QueueGetFailedJobsCase', () => {
  let loadService: jest.Mocked<Pick<QueueLoadService, 'assertExists'>>;
  let registry: jest.Mocked<IQueueRegistryPort>;
  let getFailedJobsCase: QueueGetFailedJobsCase;

  beforeEach(() => {
    loadService = { assertExists: jest.fn() };
    registry = {
      has: jest.fn(),
      listJobCounts: jest.fn(),
      findFailedJobs: jest.fn(),
      findJobState: jest.fn(),
      retryJob: jest.fn(),
      removeJob: jest.fn(),
    };
    registry.findFailedJobs.mockResolvedValue([[], 0]);
    getFailedJobsCase = new QueueGetFailedJobsCase(
      loadService as unknown as QueueLoadService,
      registry,
    );
  });

  describe('execute', () => {
    it('answers a page of the failed jobs for the clamped window', async () => {
      registry.findFailedJobs.mockResolvedValue([
        [
          {
            id: '7',
            payload: { subjectId: '12' },
            attempts: 3,
            attemptsMade: 3,
            failedReason: 'deadlock',
            stacktrace: [],
            createdAt: '2026-01-05T08:00:00.000Z',
            processedAt: '2026-01-05T08:00:01.000Z',
            failedAt: '2026-01-05T08:00:02.000Z',
          },
        ],
        21,
      ]);

      const page = await getFailedJobsCase.execute({
        queueName: 'ledger-append',
        page: 2,
        limit: 20,
      });

      expect(page).toEqual({
        page: 2,
        limit: 20,
        count: 1,
        pageCount: 2,
        total: 21,
        data: [
          {
            id: '7',
            payload: { subjectId: '12' },
            attempts: 3,
            attemptsMade: 3,
            failedReason: 'deadlock',
            stacktrace: [],
            createdAt: '2026-01-05T08:00:00.000Z',
            processedAt: '2026-01-05T08:00:01.000Z',
            failedAt: '2026-01-05T08:00:02.000Z',
          },
        ],
      });
      expect(registry.findFailedJobs).toHaveBeenCalledWith({
        queueName: 'ledger-append',
        offset: 20,
        limit: 20,
      });
    });

    it('starts at the first page of 20 jobs by default', async () => {
      await getFailedJobsCase.execute({
        queueName: 'ledger-append',
        page: undefined,
        limit: undefined,
      });

      expect(registry.findFailedJobs).toHaveBeenCalledWith({
        queueName: 'ledger-append',
        offset: 0,
        limit: 20,
      });
    });

    it('reads nothing when the check refuses the queue', async () => {
      loadService.assertExists.mockImplementation(() => {
        throw new Error('not found');
      });

      await expect(
        getFailedJobsCase.execute({ queueName: 'unknown', page: undefined, limit: undefined }),
      ).rejects.toThrow('not found');

      expect(loadService.assertExists).toHaveBeenCalledWith({ queueName: 'unknown' });
      expect(registry.findFailedJobs).not.toHaveBeenCalled();
    });
  });
});
