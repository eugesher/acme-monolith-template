import type { IOrderSnapshot } from '../../../domain';

export interface IOrderLedgerAppendPlacedCommand {
  order: IOrderSnapshot;
}
