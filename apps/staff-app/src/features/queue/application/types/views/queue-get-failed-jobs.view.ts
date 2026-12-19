import type { IPage, Nullable } from '@acme-libs/toolkit';

export type IQueueGetFailedJobsView = IPage<{
  id: string;
  payload: unknown;
  attempts: number;
  attemptsMade: number;
  failedReason: Nullable<string>;
  stacktrace: string[];
  createdAt: string;
  processedAt: Nullable<string>;
  failedAt: Nullable<string>;
}>;
