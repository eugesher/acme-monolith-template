import { PasswordValue } from '@acme-core/domain/account';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import {
  AuthEmailTakenException,
  AuthPasswordTooWeakException,
  CustomerAggregate,
  type ICustomerCandidate,
  type ICustomerSnapshot,
} from '../../domain';
import type { IAuthCredentialsPort, IAuthLedgerPort, IAuthRepositoryPort } from '../../outbound';
import type { IAuthRegisterCommand, IAuthRegisterView } from '../types';

export class AuthRegisterCase {
  constructor(
    private readonly repository: IAuthRepositoryPort,
    private readonly credentials: IAuthCredentialsPort,
    private readonly ledger: IAuthLedgerPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IAuthRegisterCommand): Promise<IAuthRegisterView> {
    const { email } = command;
    const password = PasswordValue.create(command.password);

    if (!password) {
      throw new AuthPasswordTooWeakException(PasswordValue.MIN_LENGTH);
    }

    const passwordHash = await this.credentials.hashPassword(password.text);
    const candidate = CustomerAggregate.initCandidate({ email, passwordHash });

    return await this.transaction.run(() => this.register(candidate));
  }

  private async register(candidate: ICustomerCandidate): Promise<IAuthRegisterView> {
    const registeredCustomer = await this.repository.insert(candidate);

    if (!registeredCustomer) {
      throw new AuthEmailTakenException();
    }

    const customer = registeredCustomer.toSnapshot();
    const { id, email } = customer;

    this.transaction.afterCommit(() => this.announce(customer));

    return { id, email };
  }

  private async announce(customer: ICustomerSnapshot): Promise<void> {
    await this.ledger.appendRegistered({ customer });

    this.logger.info({ id: customer.id }, 'Customer registered');
  }
}
