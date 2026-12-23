import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { ActorTypeEnum } from '@acme-core/domain/actor';
import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import {
  PRODUCT_LEDGER_PORT,
  type IProductLedgerAppendCreatedCommand,
  type IProductLedgerAppendPublishedCommand,
  type IProductLedgerPort,
} from '../../outbound';

@Injectable()
export class ProductLedgerCoreAdapter implements IProductLedgerPort {
  public static readonly PROVIDER: ClassProvider<IProductLedgerPort> = {
    provide: PRODUCT_LEDGER_PORT,
    useClass: ProductLedgerCoreAdapter,
  };

  constructor(
    @Inject(LEDGER_CORE_PORT)
    private readonly ledger: ILedgerCorePort,
  ) {}

  public async appendCreated(command: IProductLedgerAppendCreatedCommand): Promise<void> {
    const { subjectId, actorId, occurredAt, payload } = command;

    await this.ledger.enqueue({
      operationKey: `product-created:${subjectId}`,
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId,
      action: LedgerActionEnum.PRODUCT_CREATED,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId,
      payload,
      occurredAt,
    });
  }

  public async appendPublished(command: IProductLedgerAppendPublishedCommand): Promise<void> {
    const { subjectId, version, actorId, occurredAt, payload } = command;

    await this.ledger.enqueue({
      operationKey: `product-published:${subjectId}:${version}`,
      subjectType: LedgerSubjectTypeEnum.PRODUCT,
      subjectId,
      action: LedgerActionEnum.PRODUCT_PUBLISHED,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId,
      payload,
      occurredAt,
    });
  }
}
