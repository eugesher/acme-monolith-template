import type { PortToken } from '@acme-libs/toolkit';

import type {
  IProductTagFindCommand,
  IProductTagFindProductIdsCommand,
  IProductTagReplaceCommand,
  IProductTagView,
} from '../types';

export interface IProductTagPort {
  find(command: IProductTagFindCommand): Promise<IProductTagView[]>;
  replace(command: IProductTagReplaceCommand): Promise<IProductTagView[]>;
  findProductIds(command: IProductTagFindProductIdsCommand): Promise<string[]>;
}

export const PRODUCT_TAG_PORT: PortToken<IProductTagPort> = Symbol('PRODUCT_TAG_PORT');
