import type { PortToken } from '@acme-libs/toolkit';

import type { IProductStockCorePostSubtractAnnounceCommand } from '../types';

export interface IProductStockCorePostSubtractPort {
  announce(command: IProductStockCorePostSubtractAnnounceCommand): Promise<void>;
}

export const PRODUCT_STOCK_CORE_POST_SUBTRACT_PORT: PortToken<IProductStockCorePostSubtractPort> =
  Symbol('PRODUCT_STOCK_CORE_POST_SUBTRACT_PORT');
