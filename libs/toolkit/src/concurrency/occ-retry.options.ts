import type { ILoggerPort } from '@acme-libs/contracts/observability';

export interface IOccRetryOptions<TConflict> {
  subject: string;
  logger: ILoggerPort;
  maxAttempts: number;
  isConflict: (error: unknown) => error is TConflict;
  retryContext: (conflict: TConflict) => object;
  exhaustedContext: (conflict: TConflict) => object;
  onExhausted: (conflict: TConflict, attempts: number) => never;
}
