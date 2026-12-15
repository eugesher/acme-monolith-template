export interface ITagTransactionPort {
  run<T>(work: () => Promise<T>): Promise<T>;
}

export const TAG_TRANSACTION_PORT = Symbol('TAG_TRANSACTION_PORT');
