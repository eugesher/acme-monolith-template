import type { IOrderLineSnapshot } from './order-line-snapshot.interface';

export interface IOrderSnapshot {
  readonly id: string;
  readonly customerId: string;
  readonly createdAt: string;
  readonly lines: readonly IOrderLineSnapshot[];
}
