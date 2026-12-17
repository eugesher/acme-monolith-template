import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { AuthCandidateModel, AuthEmailTakenException, AuthRegisterModel } from '../../domain';
import {
  AUTH_CREDENTIALS_PORT,
  AUTH_LEDGER_PORT,
  AUTH_REGISTER_REPOSITORY_PORT,
  AUTH_TRANSACTION_PORT,
  AuthRegisterInsertOutcomeEnum,
  type IAuthCredentialsPort,
  type IAuthLedgerPort,
  type IAuthRegisterRepositoryPort,
  type IAuthTransactionPort,
} from '../../outbound';
import type { IAuthRegisterCommand, IAuthRegisterView } from '../types';

@Injectable()
export class AuthRegisterCase {
  constructor(
    @Inject(AUTH_REGISTER_REPOSITORY_PORT)
    private readonly repository: IAuthRegisterRepositoryPort,
    @Inject(AUTH_CREDENTIALS_PORT)
    private readonly credentials: IAuthCredentialsPort,
    @Inject(AUTH_LEDGER_PORT)
    private readonly ledger: IAuthLedgerPort,
    @Inject(AUTH_TRANSACTION_PORT)
    private readonly transaction: IAuthTransactionPort,
    @InjectPinoLogger(AuthRegisterCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IAuthRegisterCommand): Promise<IAuthRegisterView> {
    const { email, password } = command;

    AuthCandidateModel.assertPasswordStrength(password);

    const passwordHash = await this.credentials.hashPassword(password);
    const customerCandidate = AuthCandidateModel.create({ email, passwordHash });

    customerCandidate.assertEmail();

    const registeredCustomer = await this.transaction.run(() => this.register(customerCandidate));
    const customerLedgerPayload = registeredCustomer.toLedgerPayload();
    const customerLoggerPayload = registeredCustomer.toLoggerPayload();

    await this.ledger.appendRegistered(customerLedgerPayload);
    this.logger.info(customerLoggerPayload, 'Customer registered');

    return registeredCustomer.toSnapshot();
  }

  private async register(candidate: AuthCandidateModel): Promise<AuthRegisterModel> {
    const customerInsertPayload = candidate.toInsertPayload();
    const insertResult = await this.repository.insert(customerInsertPayload);

    if (insertResult.outcome === AuthRegisterInsertOutcomeEnum.DUPLICATE) {
      throw new AuthEmailTakenException();
    }

    const customerRecord = await this.repository.findInserted(insertResult.id);

    return AuthRegisterModel.reconstitute(customerRecord);
  }
}
