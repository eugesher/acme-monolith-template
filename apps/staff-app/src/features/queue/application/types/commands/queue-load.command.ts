export interface IQueueLoadAssertExistsCommand {
  queueName: string;
}

export interface IQueueLoadAssertJobFailedCommand {
  queueName: string;
  jobId: string;
}
