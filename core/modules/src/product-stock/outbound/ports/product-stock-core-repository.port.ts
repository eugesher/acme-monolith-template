import type { PortToken } from '@acme-libs/toolkit';

import type { ProductStockAggregate } from '../../domain';
import type { IProductStockCoreMovementView } from '../types';

export interface IProductStockCoreRepositoryPort {
  lockMany(productIds: readonly string[]): Promise<ProductStockAggregate[]>;
  append(productStocks: readonly ProductStockAggregate[]): Promise<IProductStockCoreMovementView[]>;
}

export const PRODUCT_STOCK_CORE_REPOSITORY_PORT: PortToken<IProductStockCoreRepositoryPort> =
  Symbol('PRODUCT_STOCK_CORE_REPOSITORY_PORT');
