export interface IQueueDeleteFailedJobCommand {
  queueName: string;
  jobId: string;
  actorId: string;
}
