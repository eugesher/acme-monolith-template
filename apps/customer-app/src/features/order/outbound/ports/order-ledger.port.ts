import type { PortToken } from '@acme-libs/toolkit';

import type { IOrderLedgerAppendPlacedCommand } from '../types';

export interface IOrderLedgerPort {
  appendPlaced(command: IOrderLedgerAppendPlacedCommand): Promise<void>;
}

export const ORDER_LEDGER_PORT: PortToken<IOrderLedgerPort> = Symbol('ORDER_LEDGER_PORT');
