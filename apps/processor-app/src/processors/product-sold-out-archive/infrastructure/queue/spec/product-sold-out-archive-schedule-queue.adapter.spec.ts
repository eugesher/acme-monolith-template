import type { Queue } from 'bullmq';

import { ProductSoldOutArchiveScheduleQueueAdapter } from '../product-sold-out-archive-schedule-queue.adapter';
import type { IProductSoldOutArchiveQueuePayload } from '../../../queues';

describe('ProductSoldOutArchiveScheduleQueueAdapter', () => {
  let queue: jest.Mocked<Pick<Queue, 'upsertJobScheduler'>>;
  let adapter: ProductSoldOutArchiveScheduleQueueAdapter;

  beforeEach(() => {
    queue = { upsertJobScheduler: jest.fn() };
    queue.upsertJobScheduler.mockResolvedValue({} as never);
    adapter = new ProductSoldOutArchiveScheduleQueueAdapter(
      queue as unknown as Queue<IProductSoldOutArchiveQueuePayload>,
    );
  });

  describe('register', () => {
    it('upserts one scheduler under the name of the queue, so every replica keeps the same one', async () => {
      await adapter.register({ pattern: '*/5 * * * *' });

      expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
        'product-sold-out-archive',
        { pattern: '*/5 * * * *' },
        { name: 'product-sold-out-archive' },
      );
    });

    it('passes a failing upsert through', async () => {
      queue.upsertJobScheduler.mockRejectedValue(new Error('redis is down'));

      await expect(adapter.register({ pattern: '*/5 * * * *' })).rejects.toThrow('redis is down');
    });
  });
});
