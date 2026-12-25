import type { ILoggerPort } from '@acme-libs/contracts/observability';

export interface IReplayRetryOptions {
  maxAttempts: number;
  logger: ILoggerPort;
  correlationId: string;
  label: string;
  context: object;
  replayMessage: string;
}
