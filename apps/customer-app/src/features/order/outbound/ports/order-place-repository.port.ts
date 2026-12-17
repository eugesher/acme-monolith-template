import type {
  IOrderPlaceInsertQuery,
  IOrderPlaceOrderProductInsertQuery,
  IOrderPlaceProductRecord,
  IOrderPlaceRecord,
} from '../types';

export interface IOrderPlaceRepositoryPort {
  findActiveProducts(productIds: readonly string[]): Promise<IOrderPlaceProductRecord[]>;
  insert(query: IOrderPlaceInsertQuery): Promise<string>;
  insertOrderProducts(queries: IOrderPlaceOrderProductInsertQuery[]): Promise<void>;
  findInserted(orderId: string): Promise<IOrderPlaceRecord>;
}

export const ORDER_PLACE_REPOSITORY_PORT = Symbol('ORDER_PLACE_REPOSITORY_PORT');
