import type { Customer } from '@acme-core/entities';

export type IAuthRegisterInsertQuery = Pick<Customer, 'email' | 'passwordHash' | 'status'>;
