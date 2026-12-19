import type { Product } from '@acme-core/entities';

export type ICatalogGetProductsRecordItem = Pick<Product, 'id' | 'sku' | 'name'>;

export type ICatalogGetProductsRecord = [ICatalogGetProductsRecordItem[], number];
