import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  ProductCreateModel,
  ProductSkuTakenException,
  type IProductCreateCandidate,
} from '../../domain';
import {
  PRODUCT_CREATE_REPOSITORY_PORT,
  PRODUCT_LEDGER_PORT,
  PRODUCT_TRANSACTION_PORT,
  ProductCreateInsertOutcomeEnum,
  type IProductCreateRepositoryPort,
  type IProductLedgerPort,
  type IProductTransactionPort,
} from '../../outbound';
import type { IProductCreateCommand, IProductView } from '../types';

@Injectable()
export class ProductCreateCase {
  constructor(
    @Inject(PRODUCT_CREATE_REPOSITORY_PORT)
    private readonly repository: IProductCreateRepositoryPort,
    @Inject(PRODUCT_LEDGER_PORT)
    private readonly ledger: IProductLedgerPort,
    @Inject(PRODUCT_TRANSACTION_PORT)
    private readonly transaction: IProductTransactionPort,
    @InjectPinoLogger(ProductCreateCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IProductCreateCommand): Promise<IProductView> {
    const { sku, name, actorId } = command;
    const productCandidate = ProductCreateModel.initCandidate({ sku, name });
    const createdProduct = await this.transaction.run(() => this.create(productCandidate));
    const productLedgerPayload = createdProduct.toLedgerPayload(actorId);
    const productLoggerPayload = createdProduct.toLoggerPayload();

    await this.ledger.appendCreated(productLedgerPayload);

    this.logger.info(productLoggerPayload, 'Product created');

    return createdProduct.toSnapshot();
  }

  private async create(candidate: IProductCreateCandidate): Promise<ProductCreateModel> {
    const insertResult = await this.repository.insert(candidate);

    if (insertResult.outcome === ProductCreateInsertOutcomeEnum.DUPLICATE) {
      throw new ProductSkuTakenException(candidate.sku);
    }

    const productRecord = await this.repository.findInserted(insertResult.id);

    return ProductCreateModel.reconstitute(productRecord);
  }
}
