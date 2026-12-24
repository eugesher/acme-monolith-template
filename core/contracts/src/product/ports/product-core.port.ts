import type { PortToken } from '@acme-libs/toolkit';

import type {
  IProductCoreArchiveCommand,
  IProductCoreArchiveSoldOutCommand,
  IProductCoreCreateCommand,
  IProductCoreLockOnSaleCommand,
  IProductCorePublishCommand,
  IProductCoreUpdateCommand,
  IProductCoreView,
} from '../types';

export interface IProductCorePort {
  create(command: IProductCoreCreateCommand): Promise<IProductCoreView>;
  update(command: IProductCoreUpdateCommand): Promise<IProductCoreView>;
  publish(command: IProductCorePublishCommand): Promise<IProductCoreView>;
  archive(command: IProductCoreArchiveCommand): Promise<IProductCoreView>;
  archiveSoldOut(command: IProductCoreArchiveSoldOutCommand): Promise<void>;
  lockOnSale(command: IProductCoreLockOnSaleCommand): Promise<string[]>;
}

export const PRODUCT_CORE_PORT: PortToken<IProductCorePort> = Symbol('PRODUCT_CORE_PORT');
