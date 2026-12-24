import type { PortToken } from '@acme-libs/toolkit';

import type {
  IProductCoreLedgerAppendArchivedCommand,
  IProductCoreLedgerAppendCreatedCommand,
  IProductCoreLedgerAppendPublishedCommand,
} from '../types';

export interface IProductCoreLedgerPort {
  appendCreated(command: IProductCoreLedgerAppendCreatedCommand): Promise<void>;
  appendPublished(command: IProductCoreLedgerAppendPublishedCommand): Promise<void>;
  appendArchived(command: IProductCoreLedgerAppendArchivedCommand): Promise<void>;
}

export const PRODUCT_CORE_LEDGER_PORT: PortToken<IProductCoreLedgerPort> = Symbol(
  'PRODUCT_CORE_LEDGER_PORT',
);
