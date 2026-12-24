import { ProductCoreNotFoundException } from '@acme-core/contracts/product';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import type { IProductReadRepositoryPort, IProductTagPort } from '../../outbound';
import type { IProductReplaceTagsCommand, IProductTagsView } from '../types';

export class ProductReplaceTagsCase {
  constructor(
    private readonly readRepository: IProductReadRepositoryPort,
    private readonly tag: IProductTagPort,
    private readonly transaction: ITransactionPort,
  ) {}

  public async execute(command: IProductReplaceTagsCommand): Promise<IProductTagsView> {
    return await this.transaction.run(() => this.replaceTags(command));
  }

  private async replaceTags(command: IProductReplaceTagsCommand): Promise<IProductTagsView> {
    const { productId, tagIds } = command;
    const isFound = await this.readRepository.lockOne(productId);

    if (!isFound) {
      throw new ProductCoreNotFoundException(productId);
    }

    const tags = await this.tag.replace({ productId, tagIds });

    return { data: tags };
  }
}
