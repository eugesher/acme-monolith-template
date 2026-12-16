export interface IProductSoldOutArchiveTransactionPort {
  run<T>(work: () => Promise<T>): Promise<T>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_TRANSACTION_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_TRANSACTION_PORT',
);
