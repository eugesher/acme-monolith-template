import type { PortToken } from '@acme-libs/toolkit';

export interface ITransactionPort {
  run<T>(work: () => Promise<T>): Promise<T>;
  afterCommit(hook: () => void | Promise<void>): void;
}

export const TRANSACTION_PORT: PortToken<ITransactionPort> = Symbol('TRANSACTION_PORT');
