export interface IAuthTransactionPort {
  run<T>(work: () => Promise<T>): Promise<T>;
}

export const AUTH_TRANSACTION_PORT = Symbol('AUTH_TRANSACTION_PORT');
