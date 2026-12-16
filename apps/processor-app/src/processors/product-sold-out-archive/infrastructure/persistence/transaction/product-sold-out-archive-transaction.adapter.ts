import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { TRANSACTION_PORT, type ITransactionPort } from '@acme-libs/contracts/local-storage';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_TRANSACTION_PORT,
  type IProductSoldOutArchiveTransactionPort,
} from '../../../outbound';

@Injectable()
export class ProductSoldOutArchiveTransactionAdapter implements IProductSoldOutArchiveTransactionPort {
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveTransactionPort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_TRANSACTION_PORT,
    useClass: ProductSoldOutArchiveTransactionAdapter,
  };

  constructor(
    @Inject(TRANSACTION_PORT)
    private readonly transaction: ITransactionPort,
  ) {}

  public async run<T>(work: () => Promise<T>): Promise<T> {
    return await this.transaction.run(work);
  }
}
