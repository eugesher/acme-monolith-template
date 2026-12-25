import { QueueJobNotFailedException } from '../errors';

export class QueueJobPolicy {
  private static readonly FAILED_STATE = 'failed';

  public static assertFailed(queueName: string, jobId: string, state: string): void {
    if (state !== QueueJobPolicy.FAILED_STATE) {
      throw new QueueJobNotFailedException(queueName, jobId, state);
    }
  }
}
