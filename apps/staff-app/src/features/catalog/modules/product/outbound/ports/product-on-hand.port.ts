import type { IProductOnHandLockCommand, IProductOnHandView } from '../types';

export interface IProductOnHandPort {
  lock(command: IProductOnHandLockCommand): Promise<IProductOnHandView[]>;
}

export const PRODUCT_ON_HAND_PORT = Symbol('PRODUCT_ON_HAND_PORT');
