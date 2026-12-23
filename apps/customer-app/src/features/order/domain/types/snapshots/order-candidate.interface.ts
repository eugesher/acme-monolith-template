import type { IOrderLineSnapshot } from './order-line-snapshot.interface';

export interface IOrderCandidate {
  readonly customerId: string;
  readonly lines: readonly Omit<IOrderLineSnapshot, 'id'>[];
}
