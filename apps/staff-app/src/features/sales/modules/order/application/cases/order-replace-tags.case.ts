import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { OrderNotFoundException } from '../../domain';
import type { IOrderReadRepositoryPort, IOrderTagPort } from '../../outbound';
import type { IOrderReplaceTagsCommand, IOrderTagsView } from '../types';

export class OrderReplaceTagsCase {
  constructor(
    private readonly readRepository: IOrderReadRepositoryPort,
    private readonly tag: IOrderTagPort,
    private readonly transaction: ITransactionPort,
  ) {}

  public async execute(command: IOrderReplaceTagsCommand): Promise<IOrderTagsView> {
    return await this.transaction.run(() => this.replaceTags(command));
  }

  private async replaceTags(command: IOrderReplaceTagsCommand): Promise<IOrderTagsView> {
    const { orderId, tagIds } = command;
    const isFound = await this.readRepository.lockOne(orderId);

    if (!isFound) {
      throw new OrderNotFoundException(orderId);
    }

    const tags = await this.tag.replace({ orderId, tagIds });

    return { data: tags };
  }
}
