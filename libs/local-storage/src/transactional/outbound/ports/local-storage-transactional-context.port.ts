import type { Maybe, PortToken } from '@acme-libs/toolkit';

export interface ILocalStorageTransactionalContextPort {
  run<T>(work: () => Promise<T>): Promise<T>;
  setHooks(hooks: (() => void | Promise<void>)[]): void;
  getHooks(): Maybe<(() => void | Promise<void>)[]>;
}

export const LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT: PortToken<ILocalStorageTransactionalContextPort> =
  Symbol('LOCAL_STORAGE_TRANSACTIONAL_CONTEXT_PORT');
