import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IIdempotencyCorePort } from '@acme-core/contracts/idempotency';
import type { IProductCorePort } from '@acme-core/contracts/product';

import { OrderAggregate, type IOrderSnapshot } from '../../domain';
import type {
  IOrderLedgerPort,
  IOrderReadRepositoryPort,
  IOrderRepositoryPort,
  IOrderStockPort,
  IOrderView,
} from '../../outbound';
import type { IOrderPlaceCommand } from '../types';

export class OrderPlaceCase {
  constructor(
    private readonly repository: IOrderRepositoryPort,
    private readonly readRepository: IOrderReadRepositoryPort,
    private readonly idempotency: IIdempotencyCorePort,
    private readonly ledger: IOrderLedgerPort,
    private readonly product: IProductCorePort,
    private readonly stock: IOrderStockPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IOrderPlaceCommand): Promise<IOrderView> {
    const { customerId, productIds, idempotencyKey } = command;
    const { response, isReplayed } = await this.idempotency.run(
      {
        actorType: ActorTypeEnum.CUSTOMER,
        actorId: customerId,
        key: idempotencyKey,
        body: { productIds },
      },
      () => this.place(command),
    );

    if (isReplayed) {
      this.logger.info({ idempotencyKey }, 'Order placement replayed from the idempotency store');
    }

    return response;
  }

  private async place(command: IOrderPlaceCommand): Promise<IOrderView> {
    const { customerId, productIds } = command;
    const onSaleProductIds = await this.product.lockOnSale({ productIds });
    const candidate = OrderAggregate.initCandidate({ customerId, productIds, onSaleProductIds });
    const placedOrder = await this.repository.insert(candidate);
    const order = placedOrder.toSnapshot();
    const { id: orderId, lines } = order;

    await this.stock.subtract({ customerId, lines });

    const orderView = await this.readRepository.findOne({ orderId, customerId });

    if (!orderView) {
      throw new Error(`Order ${orderId} is not readable in its own transaction`);
    }

    this.transaction.afterCommit(() => this.announce(order));

    return orderView;
  }

  private async announce(order: IOrderSnapshot): Promise<void> {
    const { id, createdAt, customerId, lines } = order;
    const orderProducts = lines.map((line) => ({ id: line.id, product: { id: line.productId } }));

    await this.ledger.appendPlaced({ order });

    this.logger.info({ id, createdAt, customerId, orderProducts }, 'Order placed');
  }
}
