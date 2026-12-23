import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IProductStockView } from '../types';

export interface IProductStockReadRepositoryPort {
  findOne(productId: string): Promise<Nullable<IProductStockView>>;
}

export const PRODUCT_STOCK_READ_REPOSITORY_PORT: PortToken<IProductStockReadRepositoryPort> =
  Symbol('PRODUCT_STOCK_READ_REPOSITORY_PORT');
