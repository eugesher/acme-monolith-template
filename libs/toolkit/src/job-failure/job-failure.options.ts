import type { ILoggerPort } from '@acme-libs/contracts/observability';

export interface IJobFailureOptions {
  logger: ILoggerPort;
  label: string;
  context: object;
  attempt: number;
  attempts: number;
  error: Error;
}
