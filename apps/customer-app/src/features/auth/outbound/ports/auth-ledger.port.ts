import type { PortToken } from '@acme-libs/toolkit';

import type { IAuthLedgerAppendRegisteredCommand } from '../types';

export interface IAuthLedgerPort {
  appendRegistered(command: IAuthLedgerAppendRegisteredCommand): Promise<void>;
}

export const AUTH_LEDGER_PORT: PortToken<IAuthLedgerPort> = Symbol('AUTH_LEDGER_PORT');
