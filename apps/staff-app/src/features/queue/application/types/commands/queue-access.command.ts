export interface IQueueAccessAssertExistsCommand {
  queueName: string;
}

export interface IQueueAccessAssertJobFailedCommand {
  queueName: string;
  jobId: string;
}
