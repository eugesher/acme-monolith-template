import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import {
  PRODUCT_STOCK_CORE_LEDGER_PORT,
  type IProductStockCoreLedgerAppendAddedCommand,
  type IProductStockCoreLedgerPort,
} from '../../outbound';

@Injectable()
export class ProductStockCoreLedgerCoreAdapter implements IProductStockCoreLedgerPort {
  public static readonly PROVIDER: ClassProvider<IProductStockCoreLedgerPort> = {
    provide: PRODUCT_STOCK_CORE_LEDGER_PORT,
    useClass: ProductStockCoreLedgerCoreAdapter,
  };

  constructor(
    @Inject(LEDGER_CORE_PORT)
    private readonly ledger: ILedgerCorePort,
  ) {}

  public async appendAdded(command: IProductStockCoreLedgerAppendAddedCommand): Promise<void> {
    const { movement, productId, sku, quantity, actorType, actorId } = command;

    await this.ledger.enqueue({
      operationKey: `product-restocked:${movement.id}`,
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId: productId,
      action: LedgerActionEnum.PRODUCT_RESTOCKED,
      actorType,
      actorId,
      payload: { sku, quantity },
      occurredAt: movement.createdAt,
    });
  }
}
