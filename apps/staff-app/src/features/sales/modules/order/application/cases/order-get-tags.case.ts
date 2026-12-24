import { OrderNotFoundException } from '../../domain';
import type { IOrderReadRepositoryPort, IOrderTagPort } from '../../outbound';
import type { IOrderGetTagsCommand, IOrderTagsView } from '../types';

export class OrderGetTagsCase {
  constructor(
    private readonly readRepository: IOrderReadRepositoryPort,
    private readonly tag: IOrderTagPort,
  ) {}

  public async execute(command: IOrderGetTagsCommand): Promise<IOrderTagsView> {
    const { orderId } = command;
    const order = await this.readRepository.findOne(orderId);

    if (!order) {
      throw new OrderNotFoundException(orderId);
    }

    const tags = await this.tag.find({ orderId });

    return { data: tags };
  }
}
