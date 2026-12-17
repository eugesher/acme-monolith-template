import { QueueGetFailedJobsCase } from '../queue-get-failed-jobs.case';
import type { IQueueRegistryPort } from '../../../outbound';
import type { QueueAccessService } from '../../services/queue-access.service';

describe('QueueGetFailedJobsCase', () => {
  let accessService: jest.Mocked<Pick<QueueAccessService, 'assertExists'>>;
  let registry: jest.Mocked<IQueueRegistryPort>;
  let getFailedJobsCase: QueueGetFailedJobsCase;

  beforeEach(() => {
    accessService = { assertExists: jest.fn() };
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
      accessService as unknown as QueueAccessService,
      registry,
    );
  });

  describe('execute', () => {
    it('answers a page of the failed jobs for the clamped window', async () => {
      registry.findFailedJobs.mockResolvedValue([
        [
          {
            id: '7',
            name: '__default__',
            data: { subjectId: '12' },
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
            name: '__default__',
            data: { subjectId: '12' },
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
      accessService.assertExists.mockImplementation(() => {
        throw new Error('not found');
      });

      await expect(
        getFailedJobsCase.execute({ queueName: 'unknown', page: undefined, limit: undefined }),
      ).rejects.toThrow('not found');

      expect(accessService.assertExists).toHaveBeenCalledWith({ queueName: 'unknown' });
      expect(registry.findFailedJobs).not.toHaveBeenCalled();
    });
  });
});
