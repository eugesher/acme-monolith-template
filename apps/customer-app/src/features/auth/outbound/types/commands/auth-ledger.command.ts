import type { ICustomerSnapshot } from '../../../domain';

export interface IAuthLedgerAppendRegisteredCommand {
  customer: ICustomerSnapshot;
}
