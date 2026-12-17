import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import {
  OrderCandidateModel,
  OrderIdempotencyKeyReusedException,
  OrderIdempotentRequestInFlightException,
  OrderPlaceModel,
} from '../../domain';
import {
  ORDER_IDEMPOTENCY_PORT,
  ORDER_INVENTORY_PORT,
  ORDER_LEDGER_PORT,
  ORDER_PLACE_REPOSITORY_PORT,
  ORDER_TRANSACTION_PORT,
  OrderIdempotencyOutcomeEnum,
  type IOrderIdempotencyPort,
  type IOrderInventoryPort,
  type IOrderLedgerPort,
  type IOrderPlaceRepositoryPort,
  type IOrderTransactionPort,
} from '../../outbound';
import type { IOrderPlaceCommand, IOrderView } from '../types';

@Injectable()
export class OrderPlaceCase {
  constructor(
    @Inject(ORDER_PLACE_REPOSITORY_PORT)
    private readonly repository: IOrderPlaceRepositoryPort,
    @Inject(ORDER_IDEMPOTENCY_PORT)
    private readonly idempotency: IOrderIdempotencyPort,
    @Inject(ORDER_INVENTORY_PORT)
    private readonly inventory: IOrderInventoryPort,
    @Inject(ORDER_LEDGER_PORT)
    private readonly ledger: IOrderLedgerPort,
    @Inject(ORDER_TRANSACTION_PORT)
    private readonly transaction: IOrderTransactionPort,
    @InjectPinoLogger(OrderPlaceCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IOrderPlaceCommand): Promise<IOrderView> {
    const { customerId, productIds, idempotencyKey } = command;
    const idempotencyClaim = await this.idempotency.claim<IOrderView>({
      customerId,
      key: idempotencyKey,
      body: { productIds },
    });

    if (idempotencyClaim.outcome === OrderIdempotencyOutcomeEnum.REPLAY) {
      this.logger.info({ idempotencyKey }, 'Order placement replayed from the idempotency store');

      return idempotencyClaim.storedResponse;
    }

    if (idempotencyClaim.outcome === OrderIdempotencyOutcomeEnum.IN_FLIGHT) {
      throw new OrderIdempotentRequestInFlightException(idempotencyKey);
    }

    if (idempotencyClaim.outcome === OrderIdempotencyOutcomeEnum.MISMATCH) {
      throw new OrderIdempotencyKeyReusedException(idempotencyKey);
    }

    const { claimId } = idempotencyClaim;
    const order = await this.write(command, claimId);
    const orderLedgerPayload = order.toLedgerPayload();
    const orderLoggerPayload = order.toLoggerPayload();

    await this.ledger.appendPlaced(orderLedgerPayload);

    this.logger.info(orderLoggerPayload, 'Order placed');

    return order.toSnapshot();
  }

  private async write(command: IOrderPlaceCommand, claimId: string): Promise<OrderPlaceModel> {
    const { customerId, idempotencyKey } = command;

    try {
      return await this.transaction.run(() => this.place(command, claimId));
    } catch (error) {
      await this.idempotency.release({ customerId, key: idempotencyKey, claimId });

      throw error;
    }
  }

  private async place(command: IOrderPlaceCommand, claimId: string): Promise<OrderPlaceModel> {
    const { customerId, productIds, idempotencyKey } = command;
    const orderCandidate = OrderCandidateModel.create({ customerId, productIds });

    orderCandidate.validate();

    const stockQuantities = await this.inventory.lock({
      productIds: orderCandidate.distinctProductIds,
    });
    const activeProducts = await this.repository.findActiveProducts(
      orderCandidate.distinctProductIds,
    );

    orderCandidate.assertProducts(activeProducts);
    orderCandidate.assertStockQuantities(stockQuantities);

    const orderInsertPayload = orderCandidate.toInsertPayload();
    const orderId = await this.repository.insert(orderInsertPayload);
    const orderProducts = orderCandidate.createOrderProducts(orderId);

    await this.repository.insertOrderProducts(orderProducts);

    const orderRecord = await this.repository.findInserted(orderId);
    const order = OrderPlaceModel.reconstitute(orderRecord);
    const movements = order.getProductStockMovements();

    await this.inventory.withdraw({ movements, customerId });

    const orderView = order.toSnapshot();

    await this.idempotency.complete({
      customerId,
      key: idempotencyKey,
      claimId,
      response: orderView,
    });

    return order;
  }
}
