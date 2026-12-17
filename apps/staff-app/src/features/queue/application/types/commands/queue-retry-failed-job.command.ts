export interface IQueueRetryFailedJobCommand {
  queueName: string;
  jobId: string;
  actorId: string;
}
