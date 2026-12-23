import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { ActorTypeEnum } from '@acme-core/domain/actor';
import { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import {
  ORDER_LEDGER_PORT,
  type IOrderLedgerAppendPlacedCommand,
  type IOrderLedgerPort,
} from '../../outbound';

@Injectable()
export class OrderLedgerCoreAdapter implements IOrderLedgerPort {
  public static readonly PROVIDER: ClassProvider<IOrderLedgerPort> = {
    provide: ORDER_LEDGER_PORT,
    useClass: OrderLedgerCoreAdapter,
  };

  constructor(
    @Inject(LEDGER_CORE_PORT)
    private readonly ledger: ILedgerCorePort,
  ) {}

  public async appendPlaced(command: IOrderLedgerAppendPlacedCommand): Promise<void> {
    const { id, customerId, createdAt, lines } = command.order;

    await this.ledger.enqueue({
      operationKey: `order-placed:${id}`,
      subjectType: LedgerSubjectTypeEnum.ORDER,
      subjectId: id,
      action: LedgerActionEnum.ORDER_PLACED,
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: customerId,
      payload: {
        customerId,
        orderProducts: lines.map((line) => ({ id: line.id, product: { id: line.productId } })),
      },
      occurredAt: createdAt,
    });
  }
}
