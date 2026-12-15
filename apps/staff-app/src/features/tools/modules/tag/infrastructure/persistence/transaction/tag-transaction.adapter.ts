import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { TRANSACTION_PORT, type ITransactionPort } from '@acme-libs/contracts/local-storage';

import { TAG_TRANSACTION_PORT, type ITagTransactionPort } from '../../../outbound';

@Injectable()
export class TagTransactionAdapter implements ITagTransactionPort {
  public static readonly PROVIDER: ClassProvider<ITagTransactionPort> = {
    provide: TAG_TRANSACTION_PORT,
    useClass: TagTransactionAdapter,
  };

  constructor(
    @Inject(TRANSACTION_PORT)
    private readonly transaction: ITransactionPort,
  ) {}

  public async run<T>(work: () => Promise<T>): Promise<T> {
    return await this.transaction.run(work);
  }
}
