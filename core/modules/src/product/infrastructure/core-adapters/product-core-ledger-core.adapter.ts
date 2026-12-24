import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import {
  PRODUCT_CORE_LEDGER_PORT,
  type IProductCoreLedgerAppendArchivedCommand,
  type IProductCoreLedgerAppendCreatedCommand,
  type IProductCoreLedgerAppendPublishedCommand,
  type IProductCoreLedgerPort,
} from '../../outbound';

@Injectable()
export class ProductCoreLedgerCoreAdapter implements IProductCoreLedgerPort {
  public static readonly PROVIDER: ClassProvider<IProductCoreLedgerPort> = {
    provide: PRODUCT_CORE_LEDGER_PORT,
    useClass: ProductCoreLedgerCoreAdapter,
  };

  constructor(
    @Inject(LEDGER_CORE_PORT)
    private readonly ledger: ILedgerCorePort,
  ) {}

  public async appendCreated(command: IProductCoreLedgerAppendCreatedCommand): Promise<void> {
    const { product, actorType, actorId } = command;
    const { id, sku, name, createdAt } = product;

    await this.ledger.enqueue({
      operationKey: `product-created:${id}`,
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId: id,
      action: LedgerActionEnum.PRODUCT_CREATED,
      actorType,
      actorId,
      payload: { sku, name },
      occurredAt: createdAt,
    });
  }

  public async appendPublished(command: IProductCoreLedgerAppendPublishedCommand): Promise<void> {
    const { product, previousStatus, actorType, actorId } = command;
    const { id, sku, version, updatedAt } = product;

    await this.ledger.enqueue({
      operationKey: `product-published:${id}:${version}`,
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId: id,
      action: LedgerActionEnum.PRODUCT_PUBLISHED,
      actorType,
      actorId,
      payload: { sku, previousStatus },
      occurredAt: updatedAt,
    });
  }

  public async appendArchived(command: IProductCoreLedgerAppendArchivedCommand): Promise<void> {
    const { product, previousStatus, actorType, actorId } = command;
    const { id, sku, version, updatedAt } = product;

    await this.ledger.enqueue({
      operationKey: `product-archived:${id}:${version}`,
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId: id,
      action: LedgerActionEnum.PRODUCT_ARCHIVED,
      actorType,
      actorId,
      payload: { sku, previousStatus },
      occurredAt: updatedAt,
    });
  }
}
