import type { IOrderLineSnapshot } from '../../../domain';

export interface IOrderStockSubtractCommand {
  customerId: string;
  lines: readonly IOrderLineSnapshot[];
}
