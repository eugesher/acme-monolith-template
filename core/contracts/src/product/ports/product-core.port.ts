import type { PortToken } from '@acme-libs/toolkit';

import type {
  IProductCoreArchiveCommand,
  IProductCoreArchiveView,
  IProductCoreLockOnSaleCommand,
} from '../types';

export interface IProductCorePort {
  archive(command: IProductCoreArchiveCommand): Promise<IProductCoreArchiveView>;
  lockOnSale(command: IProductCoreLockOnSaleCommand): Promise<string[]>;
}

export const PRODUCT_CORE_PORT: PortToken<IProductCorePort> = Symbol('PRODUCT_CORE_PORT');
