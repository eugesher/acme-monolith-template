import type {
  IOrderInventoryLockCommand,
  IOrderInventoryLockView,
  IOrderInventoryWithdrawCommand,
} from '../types';

export interface IOrderInventoryPort {
  lock(command: IOrderInventoryLockCommand): Promise<IOrderInventoryLockView[]>;
  withdraw(command: IOrderInventoryWithdrawCommand): Promise<void>;
}

export const ORDER_INVENTORY_PORT = Symbol('ORDER_INVENTORY_PORT');
