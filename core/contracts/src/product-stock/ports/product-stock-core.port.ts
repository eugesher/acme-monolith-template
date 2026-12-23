import type { PortToken } from '@acme-libs/toolkit';

import type {
  IProductStockCoreAddCommand,
  IProductStockCoreLockIsInStockCommand,
  IProductStockCoreOnHandView,
  IProductStockCoreSubtractCommand,
} from '../types';

export interface IProductStockCorePort {
  add(command: IProductStockCoreAddCommand): Promise<IProductStockCoreOnHandView>;
  lockIsInStock(command: IProductStockCoreLockIsInStockCommand): Promise<boolean>;
  subtract(command: IProductStockCoreSubtractCommand): Promise<void>;
}

export const PRODUCT_STOCK_CORE_PORT: PortToken<IProductStockCorePort> =
  Symbol('PRODUCT_STOCK_CORE_PORT');
