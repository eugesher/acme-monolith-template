import { ProductCoreNotFoundException } from '@acme-core/contracts/product';

import type { IProductReadRepositoryPort, IProductTagPort } from '../../outbound';
import type { IProductGetTagsCommand, IProductTagsView } from '../types';

export class ProductGetTagsCase {
  constructor(
    private readonly readRepository: IProductReadRepositoryPort,
    private readonly tag: IProductTagPort,
  ) {}

  public async execute(command: IProductGetTagsCommand): Promise<IProductTagsView> {
    const { productId } = command;
    const product = await this.readRepository.findOne(productId);

    if (!product) {
      throw new ProductCoreNotFoundException(productId);
    }

    const tags = await this.tag.find({ productId });

    return { data: tags };
  }
}
