import { OrderNotFoundException } from '../../domain';
import type { IOrderReadRepositoryPort, IOrderView } from '../../outbound';
import type { IOrderGetDetailsCommand } from '../types';

export class OrderGetDetailsCase {
  constructor(private readonly readRepository: IOrderReadRepositoryPort) {}

  public async execute(command: IOrderGetDetailsCommand): Promise<IOrderView> {
    const { customerId, orderId } = command;
    const order = await this.readRepository.findOne({ orderId, customerId });

    if (!order) {
      throw new OrderNotFoundException(orderId);
    }

    return order;
  }
}
