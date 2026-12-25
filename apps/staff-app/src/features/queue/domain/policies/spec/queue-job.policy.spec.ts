import { QueueJobPolicy } from '../queue-job.policy';

describe('QueueJobPolicy', () => {
  describe('assertFailed', () => {
    it('passes a failed job', () => {
      expect(() => QueueJobPolicy.assertFailed('ledger-append', '7', 'failed')).not.toThrow();
    });

    it.each(['waiting', 'active', 'delayed', 'completed', 'unknown'])(
      'refuses a job that is %s with QUEUE_JOB_NOT_FAILED',
      (state) => {
        expect(() => QueueJobPolicy.assertFailed('ledger-append', '7', state)).toThrow(
          expect.objectContaining({
            code: 'QUEUE_JOB_NOT_FAILED',
            message: `Job 7 of queue ledger-append is ${state}, not failed`,
          }) as Error,
        );
      },
    );
  });
});
