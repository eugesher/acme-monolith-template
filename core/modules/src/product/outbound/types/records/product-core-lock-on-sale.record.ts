import type { Product } from '@acme-core/entities';

export type IProductCoreLockOnSaleRecord = Pick<Product, 'id' | 'status'>;
