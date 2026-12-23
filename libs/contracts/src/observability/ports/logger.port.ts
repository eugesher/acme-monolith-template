import type { PortToken } from '@acme-libs/toolkit';

interface ILogMethod {
  (payload: object, message: string): void;
  (message: string): void;
}

export interface ILoggerPort {
  readonly info: ILogMethod;
  readonly warn: ILogMethod;
  readonly error: ILogMethod;
}

export const LOGGER_PORT: PortToken<ILoggerPort> = Symbol('LOGGER_PORT');
