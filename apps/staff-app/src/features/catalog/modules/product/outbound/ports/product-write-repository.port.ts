import type { IProductWriteUpdateQuery } from '../types';

export interface IProductWriteRepositoryPort {
  update(query: IProductWriteUpdateQuery): Promise<boolean>;
}

export const PRODUCT_WRITE_REPOSITORY_PORT = Symbol('PRODUCT_WRITE_REPOSITORY_PORT');
