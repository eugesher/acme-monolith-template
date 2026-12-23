import type { PortToken } from '@acme-libs/toolkit';

import type { IOrderStockSubtractCommand } from '../types';

export interface IOrderStockPort {
  subtract(command: IOrderStockSubtractCommand): Promise<void>;
}

export const ORDER_STOCK_PORT: PortToken<IOrderStockPort> = Symbol('ORDER_STOCK_PORT');
