import type { PortToken } from '@acme-libs/toolkit';

import type { IProductStockCoreLedgerAppendAddedCommand } from '../types';

export interface IProductStockCoreLedgerPort {
  appendAdded(command: IProductStockCoreLedgerAppendAddedCommand): Promise<void>;
}

export const PRODUCT_STOCK_CORE_LEDGER_PORT: PortToken<IProductStockCoreLedgerPort> = Symbol(
  'PRODUCT_STOCK_CORE_LEDGER_PORT',
);
