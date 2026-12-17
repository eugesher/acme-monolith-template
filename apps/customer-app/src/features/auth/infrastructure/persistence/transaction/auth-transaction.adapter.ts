import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { TRANSACTION_PORT, type ITransactionPort } from '@acme-libs/contracts/local-storage';

import { AUTH_TRANSACTION_PORT, type IAuthTransactionPort } from '../../../outbound';

@Injectable()
export class AuthTransactionAdapter implements IAuthTransactionPort {
  public static readonly PROVIDER: ClassProvider<IAuthTransactionPort> = {
    provide: AUTH_TRANSACTION_PORT,
    useClass: AuthTransactionAdapter,
  };

  constructor(
    @Inject(TRANSACTION_PORT)
    private readonly transaction: ITransactionPort,
  ) {}

  public async run<T>(work: () => Promise<T>): Promise<T> {
    return await this.transaction.run(work);
  }
}
