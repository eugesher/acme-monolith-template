import type { Customer } from '@acme-core/entities';

import type { AuthRegisterInsertOutcomeEnum } from '../enums/auth-register-insert-outcome.enum';

export type IAuthRegisterRecord = Pick<Customer, 'id' | 'email' | 'createdAt'>;

export type IAuthRegisterInsertRecord =
  | (Pick<Customer, 'id'> & { outcome: AuthRegisterInsertOutcomeEnum.INSERTED })
  | { outcome: AuthRegisterInsertOutcomeEnum.DUPLICATE };
