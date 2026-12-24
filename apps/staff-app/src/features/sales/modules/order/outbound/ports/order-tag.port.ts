import type { PortToken } from '@acme-libs/toolkit';

import type {
  IOrderTagFindCommand,
  IOrderTagFindOrderIdsCommand,
  IOrderTagReplaceCommand,
  IOrderTagView,
} from '../types';

export interface IOrderTagPort {
  find(command: IOrderTagFindCommand): Promise<IOrderTagView[]>;
  replace(command: IOrderTagReplaceCommand): Promise<IOrderTagView[]>;
  findOrderIds(command: IOrderTagFindOrderIdsCommand): Promise<string[]>;
}

export const ORDER_TAG_PORT: PortToken<IOrderTagPort> = Symbol('ORDER_TAG_PORT');
