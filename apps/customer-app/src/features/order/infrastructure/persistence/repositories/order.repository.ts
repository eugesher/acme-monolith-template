import { Injectable, type ClassProvider } from '@nestjs/common';

import { OrderAggregate, type IOrderCandidate } from '../../../domain';
import { ORDER_REPOSITORY_PORT, type IOrderRepositoryPort } from '../../../outbound';
import { OrderPersistenceHost } from '../host/order-persistence.host';

@Injectable()
export class OrderRepository extends OrderPersistenceHost implements IOrderRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IOrderRepositoryPort> = {
    provide: ORDER_REPOSITORY_PORT,
    useClass: OrderRepository,
  };

  public async insert(candidate: IOrderCandidate): Promise<OrderAggregate> {
    const { customerId, lines } = candidate;
    const [orderRow] = await this.orderRepository.insertReturning([{ customerId }]);
    const { id: orderId, createdAt } = orderRow;
    const lineRows = await this.orderProductRepository.insertReturning(
      lines.map(({ productId }) => ({ orderId, productId })),
    );

    return OrderAggregate.reconstitute({
      id: orderId,
      customerId,
      createdAt,
      lines: lineRows.map(({ id }, index) => ({ id, productId: lines[index].productId })),
    });
  }
}
