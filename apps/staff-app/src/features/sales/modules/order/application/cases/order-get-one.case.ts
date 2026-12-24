import { OrderNotFoundException } from '../../domain';
import type { IOrderReadRepositoryPort, IOrderView } from '../../outbound';
import type { IOrderGetOneCommand } from '../types';

export class OrderGetOneCase {
  constructor(private readonly readRepository: IOrderReadRepositoryPort) {}

  public async execute(command: IOrderGetOneCommand): Promise<IOrderView> {
    const { orderId } = command;
    const order = await this.readRepository.findOne(orderId);

    if (!order) {
      throw new OrderNotFoundException(orderId);
    }

    return order;
  }
}
