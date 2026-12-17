import type { ICatalogGetProductsQuery, ICatalogGetProductsRecord } from '../types';

export interface ICatalogGetProductsRepositoryPort {
  list(query: ICatalogGetProductsQuery): Promise<ICatalogGetProductsRecord>;
}

export const CATALOG_GET_PRODUCTS_REPOSITORY_PORT = Symbol('CATALOG_GET_PRODUCTS_REPOSITORY_PORT');
